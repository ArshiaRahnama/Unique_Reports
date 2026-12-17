UQ = UQ or {}
UQ.RES = GetCurrentResourceName()
UQ.VERSION = GetResourceMetadata(UQ.RES, 'version', 0) or '1.0.0'
UQ.Framework = nil

local Core = nil

local function detect()
    local want = tostring(Config_Shared.Framework or 'auto'):lower()
    if want == 'esx' or want == 'qb' then return want end
    if GetResourceState(Config_Shared.QB_Resource or 'qb-core') == 'started' then return 'qb' end
    return 'esx'
end

CreateThread(function()
    UQ.Framework = detect()
    if UQ.Framework == 'qb' then
        while not Core do
            local ok, obj = pcall(function() return exports[Config_Shared.QB_Resource or 'qb-core']:GetCoreObject() end)
            if ok and obj then Core = obj end
            Wait(250)
        end
    elseif GetResourceState(Config_Shared.ESX_Export or 'es_extended') == 'started' then
        while not Core do
            local ok, obj = pcall(function() return exports[Config_Shared.ESX_Export]:getSharedObject() end)
            if ok and obj then Core = obj end
            Wait(250)
        end
    else
        while not Core do
            TriggerEvent(Config_Shared.ESX_Event or 'esx:getSharedObject', function(obj) Core = obj end)
            Wait(250)
        end
    end
    ESX = UQ.Framework == 'esx' and Core or nil
    dprint(('^2[Unique Reports]^0 framework ready: %s'):format(UQ.Framework))
end)

function UQ.Ready() return Core ~= nil end
function UQ.Core() return Core end

local function licenseOf(src)
    for _, id in ipairs(GetPlayerIdentifiers(src) or {}) do
        if id:sub(1, 8) == 'license:' then return id end
    end
    return nil
end

local function qbLevel(src)
    local best = 0
    for group, lvl in pairs(Config_Shared.GroupLevels or {}) do
        if lvl > best then
            local ok, has = pcall(Core.Functions.HasPermission, src, group)
            if ok and has then best = lvl end
        end
    end
    return best
end

local function normalize(src, id, name, rp, level, raw)
    if Config_Shared.IdentifierMode == 'license' then id = licenseOf(src) or id end
    name = (name and name ~= '') and name or (GetPlayerName(src) or ('ID ' .. tostring(src)))
    rp = (rp and rp ~= '') and rp or name
    return {
        source = src,
        identifier = id,
        name = name,
        rpname = rp,
        level = level,
        permission_level = level,
        raw = raw,
        getName = function() return rp end,
        get = function(k)
            if raw and type(raw.get) == 'function' then return raw.get(k) end
            return nil
        end,
    }
end

function UQ.GetPlayer(src)
    src = tonumber(src)
    if not src or not Core then return nil end
    if UQ.Framework == 'qb' then
        local ok, P = pcall(Core.Functions.GetPlayer, src)
        if not ok or not P or not P.PlayerData then return nil end
        local d = P.PlayerData
        local ci = d.charinfo or {}
        local rp = ((ci.firstname or '') .. ' ' .. (ci.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
        return normalize(src, d.citizenid, d.name, rp, qbLevel(src), P)
    end
    local ok, x = pcall(Core.GetPlayerFromId, src)
    if not ok or not x then return nil end
    local rp
    if type(x.getName) == 'function' then
        local okn, n = pcall(x.getName)
        if okn then rp = n end
    end
    local level
    if x.permission_level ~= nil then
        level = tonumber(x.permission_level) or 0
    else
        local g = (type(x.getGroup) == 'function' and x.getGroup()) or x.group
        level = tonumber((Config_Shared.GroupLevels or {})[g]) or 0
    end
    return normalize(src, x.identifier, x.name, rp, level, x)
end

function UQ.Sources()
    local out = {}
    for _, id in ipairs(GetPlayers()) do out[#out + 1] = tonumber(id) end
    return out
end

function UQ.Level(x)
    if not x then return -1 end
    return tonumber(x.level or x.permission_level) or -1
end

function UQ.IsOnDuty(src)
    if type(Config_Server.DutyCheck) == 'function' then
        local ok, res = pcall(Config_Server.DutyCheck, src)
        return ok and res and true or false
    end
    if not Core then return false end
    if UQ.Framework == 'qb' then
        local P = Core.Functions.GetPlayer(src)
        local job = P and P.PlayerData and P.PlayerData.job
        return job and job.onduty and true or false
    end
    local x = Core.GetPlayerFromId(src)
    if not x then return false end
    local ok, duty = pcall(x.get, Config_Server.DutyKey or 'aduty')
    return ok and duty and true or false
end

function IsOnDutyAdmin(src)
    local x = UQ.GetPlayer(src)
    if not x then return false end
    if UQ.Level(x) < (tonumber(Config_Shared.accessToAdminCommand) or 1) then return false end
    if Config_Server.RequireDuty and not UQ.IsOnDuty(src) then return false end
    return true
end

function IsOnDutyAdminFor(src, buttonId)
    if not IsOnDutyAdmin(src) then return false end
    if buttonId == 'btn_ban' then
        local B = Config_Server.Ban or {}
        if not B.enabled then return false end
        return UQ.Level(UQ.GetPlayer(src)) >= (tonumber(B.minLevel) or 5)
    end
    return true
end

local CB = {}
function RegisterServerCallbackSafe(name, fn) CB[name] = fn end
function GetLocalServerCallback(name) return CB[name] end

RegisterNetEvent('Unique_Reports:cb')
AddEventHandler('Unique_Reports:cb', function(name, id, ...)
    local src = source
    local fn = CB[name]
    if type(id) ~= 'number' then return end
    if not fn then return TriggerClientEvent('Unique_Reports:cbr', src, id, nil) end
    local replied = false
    local function reply(...)
        if replied then return end
        replied = true
        TriggerClientEvent('Unique_Reports:cbr', src, id, ...)
    end
    local ok, err = pcall(fn, src, reply, ...)
    if not ok then
        print(('^1[Unique Reports]^0 callback "%s" failed: %s'):format(tostring(name), tostring(err)))
        reply(nil)
    end
end)

function UQ.Notify(src, title, lines)
    TriggerClientEvent('Unique_Reports:notify', src, title, lines or {})
end

function UQ.IssueBan(adminSrc, targetSrc, preset)
    local B = Config_Server.Ban or {}
    if not B.enabled then return false end
    if type(B.handler) == 'function' then
        local ok, res = pcall(B.handler, adminSrc, targetSrc, preset)
        return ok and res ~= false
    end
    local reason = preset.reason or preset.label or 'Banned via report'
    if (tonumber(preset.minutes) or 0) > 0 then reason = ('%s [%d min]'):format(reason, preset.minutes) end
    local ok, res = pcall(function() return exports[B.resource][B.export](targetSrc, reason, adminSrc) end)
    return ok and res ~= false
end

RegisterServerCallbackSafe('Unique_Report:banPresets', function(src, cb)
    local B = Config_Server.Ban or {}
    if not (B.enabled and IsOnDutyAdminFor(src, 'btn_ban')) then return cb({}) end
    local out = {}
    for i, p in ipairs(B.presets or {}) do out[i] = { id = p.id, label = _L(p.label), minutes = p.minutes } end
    cb(out)
end)

function UQ.Touch(src)
    local p = UQ.GetPlayer(src)
    if not p or not p.identifier then return end
    MySQL.Async.execute(
        'INSERT INTO `unique_reports_players` (`identifier`, `name`, `level`, `last_seen`) VALUES (@i, @n, @l, @t) ' ..
        'ON DUPLICATE KEY UPDATE `name` = @n, `level` = @l, `last_seen` = @t',
        { ['@i'] = p.identifier, ['@n'] = p.rpname or p.name, ['@l'] = p.level, ['@t'] = os.time() })
end

AddEventHandler('esx:playerLoaded', function(playerId)
    local src = tonumber(playerId) or source
    SetTimeout(3000, function() UQ.Touch(src) end)
end)

AddEventHandler('QBCore:Server:PlayerLoaded', function(Player)
    local src = Player and Player.PlayerData and Player.PlayerData.source
    if src then SetTimeout(3000, function() UQ.Touch(src) end) end
end)

CreateThread(function()
    while not UQ.Ready() do Wait(500) end
    while true do
        for _, src in ipairs(UQ.Sources()) do UQ.Touch(src) end
        Wait(300000)
    end
end)

CreateThread(function()
    Wait(1500)
    if GetResourceState('oxmysql') ~= 'started' then
        print('^1[Unique Reports] oxmysql is not started - ensure oxmysql before this resource.^0')
    end
end)

RegisterCommand('uq_reports_status', function(src)
    if src ~= 0 then return end
    print(('^5[Unique Reports]^0 v%s | framework=%s | locale=%s | duty-required=%s | ban=%s'):format(
        UQ.VERSION, UQ.Ready() and UQ.Framework or 'NOT READY', tostring(Config_Shared.Locale),
        tostring(Config_Server.RequireDuty), tostring((Config_Server.Ban or {}).enabled)))
end, true)

exports('IsOnDutyAdmin', function(src) return IsOnDutyAdmin(src) end)

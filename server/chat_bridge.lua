if not Config_Shared.ChatBridge then return end

local RATE_WINDOW = 30 * 60
local MAX_MSG     = 128

local function catByLabel(label)
    for _, c in ipairs(Config_Shared.Categories) do
        if c.unique and (c.label == label or c.uniqueKey == label) then return c end
    end
end

local function catLabel(key)
    local c = Config_Shared.GetCategory(key)
    return c and c.label or tostring(key)
end

local function sourceOf(identifier)
    local x = Rep.GetPlayerByIdentifier(identifier)
    return x and x.source or nil
end

local function pushStatus(row, status, adminName)
    local src = sourceOf(row.identifier)
    if not src then return end
    TriggerClientEvent('UniqueRep:status', src, {
        status = status, adminName = adminName or row.admin_name,
        cat = catLabel(row.category), message = row.sub,
        time = tonumber(row.created_at) or os.time(), reportId = row.ID,
    })
end

local _Accept, _Close = AcceptReport, CloseReport

function AcceptReport(src, reportId, cb)
    _Accept(src, reportId, function(res)
        if res and res.r then
            local row = Rep.GetReport(res.id or reportId)
            if row then pushStatus(row, 'pending', row.admin_name) end
        end
        if cb then cb(res) end
    end)
end

function CloseReport(src, reportId, cb)
    _Close(src, reportId, function(res)
        if res and res.r then

            local row = Rep.GetReport(reportId)
            if row then pushStatus(row, 'closed', row.admin_name) end
        end
        if cb then cb(res) end
    end)
end

CreateThread(function()
    while not Rep.Ready() do Wait(200) end

    RegisterServerCallbackSafe('UniqueRep:checkPendingRating', function(source, cb)
        local identifier = Rep.GetIdentifier(source)
        if not identifier then return cb({ hasPending = false }) end
        local rows = MySQL.Sync.fetchAll([[
            SELECT ID, admin_name FROM reports
            WHERE identifier = @id AND status = 'close' AND (rating IS NULL OR rating = 0)
              AND closed_at > @since AND admin IS NOT NULL
            ORDER BY ID DESC LIMIT 1
        ]], { ['@id'] = identifier, ['@since'] = os.time() - RATE_WINDOW })
        local r = rows and rows[1]
        if not r then return cb({ hasPending = false }) end
        cb({ hasPending = true, reportId = r.ID, adminName = r.admin_name or '' })
    end)

    RegisterServerCallbackSafe('UniqueRep:getReports', function(source, cb)
        if not Rep.HasAccess(source, Config_Shared.accessToAdminCommand) then
            return cb({ r = false })
        end
        local function owner(row)
            local x = Rep.GetPlayerByIdentifier(row.identifier)
            return {
                id = x and x.source or 0,
                name = row.Name or 'N/A',
                level = x and UQ.Level(x) or 0,
            }
        end

        local active = MySQL.Sync.fetchAll([[
            SELECT r.ID, r.sub, r.category, r.status, r.identifier, r.admin_name, r.created_at, u.`name` AS Name
            FROM reports r LEFT JOIN unique_reports_players u ON u.identifier = r.identifier
            WHERE r.status IN ('pending','accept')
            ORDER BY r.ID DESC LIMIT 100
        ]], {}) or {}

        local reports = {}
        for _, row in ipairs(active) do
            local accepted = row.status == 'accept'
            reports[tostring(row.ID)] = {
                owner   = owner(row),
                status  = accepted and 'pending' or 'open',
                cat     = catLabel(row.category),
                message = row.sub,
                time    = tonumber(row.created_at) or 0,
                respond = accepted and { name = row.admin_name or '' } or nil,
            }
        end

        local done = MySQL.Sync.fetchAll([[
            SELECT r.ID, r.sub, r.category, r.identifier, r.admin_name, r.created_at, r.closed_at, u.`name` AS Name
            FROM reports r LEFT JOIN unique_reports_players u ON u.identifier = r.identifier
            WHERE r.status = 'close'
            ORDER BY r.closed_at DESC LIMIT 40
        ]], {}) or {}

        local closed = {}
        for _, row in ipairs(done) do
            closed[#closed + 1] = {
                owner = owner(row), cat = catLabel(row.category), message = row.sub,
                time = tonumber(row.created_at) or 0, closedAt = tonumber(row.closed_at) or 0,
                action = 'accepted', closedBy = { name = row.admin_name or '?' },
            }
        end

        cb({ r = true, reports = reports, closed = closed })
    end)
end)

local function submitReport(src, message, categoryLabel)
    local cat = catByLabel(tostring(categoryLabel or ''))
    if not cat then return Rep.Notify(src, ReportLan.invalidCategory) end

    message = Rep.Clean(tostring(message or ''), MAX_MSG * 4) or ''
    if Rep.Len(message) > MAX_MSG then message = message:sub(1, MAX_MSG) end

    local L = Config_Shared.Limits
    local title = cat.label
    if Rep.Len(title) < L.titleMin then title = 'Report: ' .. title end
    local info = message
    if Rep.Len(info) < L.infoMin then info = ('%s | %s'):format(cat.label, message) end
    if Rep.Len(info) < L.infoMin then info = info .. _L(" (quick report)") end

    local create = GetLocalServerCallback('Unique_Report:create')
    if not create then return Rep.Notify(src, ReportLan.err) end
    create(src, function(res)
        if not res or not res.r then
            return Rep.Notify(src, (res and res.msg) or ReportLan.err)
        end
        local row = Rep.GetReport(res.id)
        if row then pushStatus(row, 'open') end
    end, { category = cat.key, title = title, info = info })
end

RegisterNetEvent('UniqueRep:submit')
AddEventHandler('UniqueRep:submit', function(message, categoryLabel)
    submitReport(source, message, categoryLabel)
end)

local newPlayerSent = {}

RegisterNetEvent('SendReport')
AddEventHandler('SendReport', function(message)
    local src = source
    if newPlayerSent[src] then return end
    newPlayerSent[src] = true
    submitReport(src, message, 'More')
end)

AddEventHandler('playerDropped', function()
    newPlayerSent[source] = nil
end)

RegisterNetEvent('UniqueRep:rate')
AddEventHandler('UniqueRep:rate', function(reportId, rating10)
    local src = source
    rating10 = tonumber(rating10)
    if not rating10 then return end
    local rating5 = math.max(1, math.min(5, math.ceil(rating10 / 2)))
    local rate = GetLocalServerCallback('Unique_Report:rate')
    if rate then rate(src, function() end, reportId, rating5) end
end)

RegisterNetEvent('UniqueRep:cancel')
AddEventHandler('UniqueRep:cancel', function()
    local src = source
    local identifier = Rep.GetIdentifier(src)
    if not identifier then return end

    MySQL.Async.execute(
        "UPDATE reports SET status = 'archive' WHERE identifier = @id AND status = 'pending'",
        { ['@id'] = identifier }, function(n)
            if (n or 0) > 0 then
                Rep.RefreshAdminLists()
                TriggerClientEvent('UniqueRep:hide', src)
            end
        end)
end)

RegisterNetEvent('UniqueRep:sync')
AddEventHandler('UniqueRep:sync', function()
    local src = source
    local identifier = Rep.GetIdentifier(src)
    if not identifier then return end
    local rows = MySQL.Sync.fetchAll([[
        SELECT * FROM reports WHERE identifier = @id
          AND (status IN ('pending','accept')
               OR (status = 'close' AND (rating IS NULL OR rating = 0) AND closed_at > @since AND admin IS NOT NULL))
        ORDER BY ID DESC LIMIT 1
    ]], { ['@id'] = identifier, ['@since'] = os.time() - RATE_WINDOW })
    local row = rows and rows[1]
    if not row then return end
    if row.status == 'pending' then pushStatus(row, 'open')
    elseif row.status == 'accept' then pushStatus(row, 'pending', row.admin_name)
    else pushStatus(row, 'closed', row.admin_name) end
end)

RegisterNetEvent('UniqueRep:spectate')
AddEventHandler('UniqueRep:spectate', function(ownerPid)
    local src = source
    ownerPid = tonumber(ownerPid)
    if not Rep.HasAccess(src, Config_Shared.AccessToSpect) then return Rep.Notify(src, ReportLan.notAccess) end
    if not ownerPid or ownerPid <= 0 or not GetPlayerName(ownerPid) then return Rep.Notify(src, ReportLan.notOnline) end
    local rows = MySQL.Sync.fetchAll(
        "SELECT ID FROM reports WHERE identifier = @t AND status IN ('pending','accept') LIMIT 1",
        { ['@t'] = Rep.GetIdentifier(ownerPid) })
    if not rows or #rows == 0 then return Rep.Notify(src, ReportLan.reportnotfound) end
    TriggerClientEvent(Config_Server.SpectateEvent or 'esx_spectate:spectatexxxx', src, ownerPid)
end)

local function dialReporter(adminSrc, ownerPid)
    local ok, number = pcall(function()
        return MySQL.Sync.fetchScalar(Config_Server.PhoneQuery, { ['@id'] = Rep.GetIdentifier(ownerPid) })
    end)
    if not ok or not number or tostring(number) == '' then
        return Rep.Notify(adminSrc, _L("This player's phone number was not found."))
    end
    TriggerClientEvent('UniqueRep:startCall', adminSrc, tostring(number))
end

RegisterNetEvent('UniqueRep:accept')
AddEventHandler('UniqueRep:accept', function(ownerPid)
    local src = source
    ownerPid = tonumber(ownerPid)
    if not ownerPid or ownerPid <= 0 or not GetPlayerName(ownerPid) then return Rep.Notify(src, ReportLan.notOnline) end
    local rows = MySQL.Sync.fetchAll(
        "SELECT ID, status, admin FROM reports WHERE identifier = @t AND status IN ('pending','accept') ORDER BY ID DESC LIMIT 1",
        { ['@t'] = Rep.GetIdentifier(ownerPid) })
    local r = rows and rows[1]
    if not r then return Rep.Notify(src, ReportLan.reportnotfound) end

    if r.status == 'pending' then
        AcceptReport(src, r.ID, function(res)
            if res and res.r then dialReporter(src, ownerPid)
            else Rep.Notify(src, (res and res.msg) or ReportLan.err) end
        end)
    elseif r.admin == Rep.GetIdentifier(src) then
        dialReporter(src, ownerPid)
    else
        Rep.Notify(src, ReportLan.acceptByauthor)
    end
end)

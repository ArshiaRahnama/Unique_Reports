local pending, nextId = {}, 0
local TIMEOUT_MS = 15000

function UQ_TriggerServerCallback(name, cb, ...)
    nextId = nextId + 1
    local id = nextId
    pending[id] = cb
    TriggerServerEvent('Unique_Reports:cb', name, id, ...)
    SetTimeout(TIMEOUT_MS, function()
        local f = pending[id]
        if f then pending[id] = nil; f(nil) end
    end)
end

RegisterNetEvent('Unique_Reports:cbr')
AddEventHandler('Unique_Reports:cbr', function(id, ...)
    local f = pending[id]
    if f then pending[id] = nil; f(...) end
end)

function UQ_Notify(msg)
    msg = tostring(msg or '')
    if msg == '' then return end
    local fw = tostring(Config_Shared.Framework or 'auto'):lower()
    local qb = fw == 'qb' or (fw == 'auto' and GetResourceState(Config_Shared.QB_Resource or 'qb-core') == 'started')
    if qb then return TriggerEvent('QBCore:Notify', msg) end
    if GetResourceState(Config_Shared.ESX_Export or 'es_extended') == 'started' or GetResourceState('essentialmode') == 'started' then
        return TriggerEvent('esx:showNotification', msg)
    end
    BeginTextCommandThefeedPost('STRING')
    AddTextComponentSubstringPlayerName(msg)
    EndTextCommandThefeedPostTicker(false, false)
end

RegisterNetEvent('Unique_Reports:notify')
AddEventHandler('Unique_Reports:notify', function(title, lines)
    local t = {}
    if title and title ~= '' then t[#t + 1] = '~y~' .. tostring(title) .. '~s~' end
    for _, l in ipairs(lines or {}) do t[#t + 1] = tostring(l) end
    UQ_Notify(table.concat(t, '\n'))
end)

function UQ_VisibleCategories()
    if Config_Shared.ChatBridge then return Config_Shared.Categories end
    local out = {}
    for _, c in ipairs(Config_Shared.Categories) do
        if not c.unique then out[#out + 1] = c end
    end
    return out
end

RegisterNetEvent('Unique_Reports:toast')
AddEventHandler('Unique_Reports:toast', function(msg) UQ_Notify(msg) end)

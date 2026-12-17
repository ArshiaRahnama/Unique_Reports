if not Config_Shared.ChatBridge then return end

local CC = Client_Config or {}
local lastCmd = 0
local function throttled()
    if GetGameTimer() - lastCmd < ((Client_Config or CC).commandCooldown or 1500) then return true end
    lastCmd = GetGameTimer()
    return false
end

local function uniqueCategories()
    local list = {}
    for _, c in ipairs(Config_Shared.Categories) do
        if c.unique then list[#list + 1] = { key = c.uniqueKey, label = c.label } end
    end
    return list
end

RegisterCommand('report', function()
    if throttled() then return end
    UQ_TriggerServerCallback('UniqueRep:checkPendingRating', function(res)
        if res and res.hasPending then
            TriggerEvent('chat:openRatingDirect', res.adminName, res.reportId)
        else
            TriggerEvent('chat:openReportSubmit', uniqueCategories())
        end
    end)
end, false)

AddEventHandler('chat:reportSubmitted', function(message, category)
    TriggerServerEvent('UniqueRep:submit', message, category)
end)

AddEventHandler('chat:ratingSubmitted', function(reportId, rating)
    TriggerServerEvent('UniqueRep:rate', reportId, rating)
end)

AddEventHandler('chat:ticketCancel', function()
    TriggerServerEvent('UniqueRep:cancel')
end)

RegisterNetEvent('UniqueRep:status')
AddEventHandler('UniqueRep:status', function(d)
    TriggerEvent('chat:ticketStatusUpdate', d.status, d.adminName, d.cat, d.message, d.time, nil, d.reportId)
    TriggerEvent('chat:setTicketCancelAllowed', d.status == 'open')
end)

RegisterNetEvent('UniqueRep:hide')
AddEventHandler('UniqueRep:hide', function()
    TriggerEvent('chat:ticketHide')
end)

RegisterNetEvent('esx:playerLoaded')
AddEventHandler('esx:playerLoaded', function() Wait(3000); TriggerServerEvent('UniqueRep:sync') end)
RegisterNetEvent('QBCore:Client:OnPlayerLoaded')
AddEventHandler('QBCore:Client:OnPlayerLoaded', function() Wait(3000); TriggerServerEvent('UniqueRep:sync') end)
CreateThread(function()
    Wait(6000)
    TriggerServerEvent('UniqueRep:sync')
end)

RegisterNetEvent('UniqueRep:startCall')
AddEventHandler('UniqueRep:startCall', function(number)
    if GetResourceState('Unique_Phone') ~= 'started' then
        UQ_Notify(_L("~r~Phone is not available."))
        return
    end
    local ok = pcall(function() exports['Unique_Phone']:StartCall(tostring(number)) end)
    if not ok then UQ_Notify(_L("~r~Failed to start the call.")) end
end)

local panelOpen = false

local function fetch(cb)
    UQ_TriggerServerCallback('UniqueRep:getReports', function(res)
        if res and res.r then cb(res.reports or {}, res.closed or {}) end
    end)
end

RegisterCommand((Client_Config or CC).CommandForAdmin or 'areport', function()
    if throttled() then return end
    if panelOpen then
        panelOpen = false
        return TriggerEvent('chat:rpHidePanel')
    end
    UQ_TriggerServerCallback('UniqueRep:getReports', function(res)
        if not (res and res.r) then return end
        panelOpen = true
        TriggerEvent('chat:rpShowPanel', res.reports or {}, res.closed or {})
        CreateThread(function()
            while panelOpen do
                Wait(3000)
                if panelOpen then
                    fetch(function(r, c) TriggerEvent('chat:rpUpdatePanel', r, c) end)
                end
            end
        end)
    end)
end, false)

AddEventHandler('chat:rpActionFromNUI', function(action, id)
    if action == 'tickets' then return OpenTicketPanel() end
    id = tonumber(id)
    if not id then return end
    if action == 'spectate' then
        TriggerServerEvent('UniqueRep:spectate', id)
    elseif action == 'acall' then
        TriggerServerEvent('UniqueRep:accept', id)
    end
end)

if ((Client_Config or CC).KeyForAdmin or '') ~= '' then
    RegisterKeyMapping((Client_Config or CC).CommandForAdmin or 'areport', _L("Admin report panel"), 'keyboard', (Client_Config or CC).KeyForAdmin)
end

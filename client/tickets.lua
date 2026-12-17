local nuiFocusActive = false
local isAdminPanel   = false

local function send(action, payload)
    payload = payload or {}
    payload._uniqueTicket = true
    payload.uticket = action
    if action == 'open' then payload.i18n = UQ_I18N() end
    SendNUIMessage(payload)
end

local function setFocus(on)
    SetNuiFocus(on, on)
    nuiFocusActive = on
end

local function notify(msg)
    UQ_Notify(msg)
end

local function openPanel(asAdmin)
    isAdminPanel = asAdmin
    send('open', { admin = asAdmin })
    setFocus(true)
end

local function closePanel()
    send('close')
    setFocus(false)
end

AddEventHandler('Unique_Ticket:openMine', function()
    openPanel(false)
end)

function OpenTicketPanel()
    TriggerEvent('Unique_Report:openLegacyAdmin', true)
    SendNUIMessage({ _uniqueReport = true, ureport = 'openTicketsTab' })
end

RegisterNetEvent('Unique_Ticket:push', function(ticketId, detail)
    send('live', { id = ticketId, detail = detail })
end)

local function cbWrap(cb)
    local done = false
    return function(result)
        if done then return end
        done = true
        cb(result == nil and { r = false, msg = _L("Could not reach the server. Try again.") } or result)
    end
end

RegisterNUICallback('ticket:openMine', function(_, rawCb)
    local cb = cbWrap(rawCb)
    TriggerEvent('Unique_Report:closeLegacy')
    SetTimeout(150, function() openPanel(false) end)
    cb({ r = true })
end)

RegisterNUICallback('ticket:create', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:create', cb, data)
end)

RegisterNUICallback('ticket:createFromReport', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:createFromReport', cb, data.reportId)
end)

RegisterNUICallback('ticket:listOpenReports', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:listOpenReports', cb)
end)

RegisterNUICallback('ticket:getMine', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:getMine', cb)
end)

RegisterNUICallback('ticket:getAll', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:getAll', cb, data)
end)

RegisterNUICallback('ticket:getDetail', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:getDetail', cb, data.id)
end)

RegisterNUICallback('ticket:sendMessage', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:sendMessage', cb, data.id, data.text)
end)

RegisterNUICallback('ticket:setStatus', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:setStatus', cb, data.id, data.status)
end)

RegisterNUICallback('ticket:setPriority', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:setPriority', cb, data.id, data.priority)
end)

RegisterNUICallback('ticket:getLinkedReport', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:getLinkedReport', cb, data.reportId)
end)

RegisterNUICallback('ticket:getReportTicketIds', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:getReportTicketIds', cb, data.reportId)
end)

RegisterNUICallback('ticket:searchPlayer', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:searchPlayer', cb, data.query)
end)

RegisterNUICallback('ticket:addParticipant', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:addParticipant', cb, data.id, data.identifier, data.name)
end)

RegisterNUICallback('ticket:removeParticipant', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:removeParticipant', cb, data.id, data.identifier)
end)

RegisterNUICallback('ticket:getOnlineAdmins', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:getOnlineAdmins', cb)
end)

RegisterNUICallback('ticket:assignAdmin', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:assignAdmin', cb, data.id, data.identifier, data.name)
end)

RegisterNUICallback('ticket:unassignAdmin', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Ticket:unassignAdmin', cb, data.id, data.identifier)
end)

RegisterNUICallback('ticket:exit', function(_, rawCb)
    local cb = cbWrap(rawCb)
    if nuiFocusActive then setFocus(false) end
    cb({ ok = true })
end)

RegisterNUICallback('ticket:config', function(_, rawCb)
    local cb = cbWrap(rawCb)
    cb({
        r = true,
        categories = Ticket_Config.Categories,
        priorities = Ticket_Config.Priorities,
        statuses   = Ticket_Config.Statuses,
        isAdmin    = isAdminPanel,
    })
end)

CreateThread(function()
    while true do
        Wait(0)
        if nuiFocusActive then
            if IsControlJustReleased(0, 200) or IsControlJustReleased(0, 322) then
                closePanel()
            end
        else
            Wait(250)
        end
    end
end)

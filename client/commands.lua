if not Config_Shared.ChatBridge then

    local adminCmd = Client_Config.CommandForAdmin or 'areport'
    local last = 0
    RegisterCommand(adminCmd, function()
        if GetGameTimer() - last < (Client_Config.commandCooldown or 1500) then return end
        last = GetGameTimer()
        TriggerEvent('Unique_Report:openLegacyAdmin')
    end, false)
    if (Client_Config.KeyForAdmin or '') ~= '' then
        RegisterKeyMapping(adminCmd, 'Unique Reports - admin queue', 'keyboard', Client_Config.KeyForAdmin)
    end
end

RegisterCommand(Client_Config.CommandForTickets or 'tickets', function()
    TriggerEvent('Unique_Ticket:openMine')
end, false)

RegisterCommand(Client_Config.CommandForAdminTickets or 'atickets', function()
    if OpenTicketPanel then OpenTicketPanel() end
end, false)

exports('OpenReportPanel', function() ExecuteCommand(Client_Config.CommandForUser or 'report') end)
exports('OpenAdminPanel',  function() TriggerEvent('Unique_Report:openLegacyAdmin') end)
exports('OpenMyTickets',   function() TriggerEvent('Unique_Ticket:openMine') end)

function FullRevive()
    local ev = Client_Config.ReviveEvent
    if ev and ev ~= '' then return TriggerEvent(ev) end
    local ped = PlayerPedId()
    local c = GetEntityCoords(ped)
    NetworkResurrectLocalPlayer(c.x, c.y, c.z, GetEntityHeading(ped), true, false)
    ClearPedBloodDamage(PlayerPedId())
    SetEntityHealth(PlayerPedId(), GetEntityMaxHealth(PlayerPedId()))
end

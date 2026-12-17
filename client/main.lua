local nuiFocusActive  = false
local activePanel     = nil
local lastUserCmd     = 0
local lastAdminCmd    = 0
local returnCoords    = nil
local adminCarHandle  = nil
local isFrozen        = false

local function notify(msg)
    UQ_Notify(msg)
end

local function send(action, payload)
    payload = payload or {}
    payload._uniqueReport = true
    payload.ureport = action
    if action:sub(1, 4) == 'show' then payload.i18n = UQ_I18N() end
    SendNUIMessage(payload)
end

local function setFocus(on, panel)
    SetNuiFocus(on, on)
    nuiFocusActive = on
    activePanel = on and panel or nil
end

CreateThread(function()
    while true do
        Wait(nuiFocusActive and 0 or 250)
        if nuiFocusActive then
            DisableControlAction(0, 200, true)
            DisableControlAction(0, 322, true)

            local pressed = IsDisabledControlJustPressed(0, 200)
                or IsDisabledControlJustPressed(0, 322)

            if pressed then
                send('hideAll')
                setFocus(false)
            elseif IsPauseMenuActive() then

                SetPauseMenuActive(false)
                send('hideAll')
                setFocus(false)
            end
        else
            Wait(250)
        end
    end
end)

local function openUserPanel()
    send('showUserPanel', {
        config = {
            chatBridge = Config_Shared.ChatBridge and true or false,
            ui         = Config_Shared.UI,
            categories = UQ_VisibleCategories(),
            priorities = Config_Shared.Priorities,
            limits     = Config_Shared.Limits,
            server     = Config_Shared.ServerName,
            site       = Config_Shared.ServerSite,
        }
    })
    setFocus(true, 'user')
end

local function openAdminPanel()
    send('showAdminPanel', {
        config = {
            categories = UQ_VisibleCategories(),
            priorities = Config_Shared.Priorities,
            limits     = Config_Shared.Limits,
            server     = Config_Shared.ServerName,
            site       = Config_Shared.ServerSite,
            canned     = Config_Shared.CannedReplies,
            ui         = Config_Shared.UI,
            audit      = (Config_Shared.Audit and Config_Shared.Audit.enabled) and true or false,
        }
    })
    setFocus(true, 'admin')
end

local function closePanels()
    send('hideAll')
    setFocus(false)
end

RegisterCommand(Client_Config.CommandForUser, function()
    local now = GetGameTimer()
    if now - lastUserCmd < Client_Config.commandCooldown then return end
    lastUserCmd = now

    if nuiFocusActive and activePanel == 'user' then
        closePanels()
    else
        openUserPanel()
    end
end, false)

RegisterNetEvent('Unique_Report:openLegacyAdmin')
AddEventHandler('Unique_Report:openLegacyAdmin', function(forceOpen)
    if not forceOpen and nuiFocusActive and activePanel == 'admin' then
        return closePanels()
    end
    UQ_TriggerServerCallback('Unique_Report:getAccess', function(has)
        if not has then return notify(ReportLan.notAccess) end
        openAdminPanel()
    end, Config_Shared.accessToAdminCommand)
end)

AddEventHandler('Unique_Report:closeLegacy', function() closePanels() end)

if Client_Config.KeyForUser ~= "" then
    RegisterKeyMapping(Client_Config.CommandForUser, _L("Open ticket"), 'keyboard', Client_Config.KeyForUser)
end

local function cbWrap(cb)
    local done = false
    return function(result)
        if done then return end
        done = true
        cb(result == nil and { ok = true } or result)
    end
end

RegisterNUICallback('create', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:create', cb, {
        title    = data.title,
        info     = data.info,
        category = data.category,
        targetId = data.targetId,
    })
end)

RegisterNUICallback('getMine', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:getMine', cb)
end)

RegisterNUICallback('getAll', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:getAll', cb, { status = data and data.status })
end)

RegisterNUICallback('getActive', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:getActive', cb)
end)

RegisterNUICallback('topAdmins', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:topAdmins', cb)
end)

RegisterNUICallback('stats', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:stats', cb)
end)

RegisterNUICallback('audit', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:audit', cb, data or {})
end)

RegisterNUICallback('accept', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:accept', cb, data.id)
end)

RegisterNUICallback('close', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:close', cb, data.id)
end)

RegisterNUICallback('archive', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:archive', cb, data.id)
end)

RegisterNUICallback('delete', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:delete', cb, data.id)
end)

RegisterNUICallback('chat', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:chat', cb, data.id, data.text)
end)

RegisterNUICallback('macros', function(_, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:getMacros', function(list)
        cb({ r = true, data = list or {} })
    end)
end)

RegisterNUICallback('macro', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:macro', cb, data.id, data.key)
end)

RegisterNUICallback('rate', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:rate', cb, data.id, data.rating)
    setFocus(false)
end)

RegisterNUICallback('setNote', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:setNote', cb, data.id, data.note)
end)

RegisterNUICallback('voiceCheck', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:voiceCheck', cb, data.pid)
end)

RegisterNUICallback('banPresets', function(_, rawCb)
    local cb = cbWrap(rawCb)

    UQ_TriggerServerCallback('Unique_Report:banPresets', function(presets)
        cb({ r = true, data = presets or {} })
    end)
end)

RegisterNUICallback('banClose', function(data, rawCb)
    local cb = cbWrap(rawCb)
    UQ_TriggerServerCallback('Unique_Report:banClose', cb, data.id, data.presetId)
end)

RegisterNUICallback('action', function(data, rawCb)
    local cb = cbWrap(rawCb)
    local allowed = {
        revive = true, teleport = true, bring = true,
        givecar = true, spect = true, freeze = true, ['return'] = true,
    }
    if allowed[data.kind] then
        if data.kind == 'teleport' or data.kind == 'spect' then

            returnCoords = GetEntityCoords(PlayerPedId())
        end
        if data.kind == 'spect' then closePanels() end
        TriggerServerEvent('Unique_Report:action', data.kind, data.id)
    end
    cb({ ok = true })
end)

RegisterNUICallback('notify', function(data, rawCb)
    local cb = cbWrap(rawCb)
    if data and data.msg then notify(data.msg) end
    cb({ ok = true })
end)

RegisterNUICallback('exit', function(_, rawCb)
    local cb = cbWrap(rawCb)

    if nuiFocusActive then setFocus(false) end
    cb({ ok = true })
end)

RegisterNUICallback('copy', function(data, rawCb)
    local cb = cbWrap(rawCb)
    if data and data.text then notify(_L("Copied: ") .. data.text) end
    cb({ ok = true })
end)

RegisterNetEvent('Unique_Report:refreshList')
AddEventHandler('Unique_Report:refreshList', function()
    send('refreshList')
end)

RegisterNetEvent('Unique_Report:refreshChat')
AddEventHandler('Unique_Report:refreshChat', function(which)
    send('refreshChat', { side = which })
end)

RegisterNetEvent('Unique_Report:ping')
AddEventHandler('Unique_Report:ping', function(kind)
    send('ping', { kind = kind })
end)

RegisterNetEvent('Unique_Report:askRating')
AddEventHandler('Unique_Report:askRating', function(reportId, adminName)
    if Client_Config.UniqueReportUI then return end
    send('askRating', { id = reportId, adminName = adminName })
    setFocus(true, 'rating')
end)

RegisterNetEvent('Unique_Report:closedCleanup')
AddEventHandler('Unique_Report:closedCleanup', function()
    if Client_Config.DeleteAdminCarOnClose and adminCarHandle and DoesEntityExist(adminCarHandle) then
        DeleteEntity(adminCarHandle)
        adminCarHandle = nil
    end
    send('activeClosed')
end)

RegisterNetEvent('Unique_Report:doRevive')
AddEventHandler('Unique_Report:doRevive', function()
    FullRevive()
    SetPlayerInvincible(PlayerId(), false)
end)

RegisterNetEvent('Unique_Report:teleportTo')
AddEventHandler('Unique_Report:teleportTo', function(coords, isAdmin)
    if isAdmin then returnCoords = GetEntityCoords(PlayerPedId()) end

    local ped = PlayerPedId()
    DoScreenFadeOut(300)
    Wait(350)
    SetEntityCoords(ped, coords.x, coords.y, coords.z + 1.0, false, false, false, false)

    local t = GetGameTimer()
    while not HasCollisionLoadedAroundEntity(ped) and GetGameTimer() - t < 5000 do
        RequestCollisionAtCoord(coords.x, coords.y, coords.z)
        Wait(10)
    end
    local ok, ground = GetGroundZFor_3dCoord(coords.x, coords.y, coords.z + 10.0, false)
    if ok then SetEntityCoords(ped, coords.x, coords.y, ground + 1.0, false, false, false, false) end

    DoScreenFadeIn(400)
end)

RegisterNetEvent('Unique_Report:returnBack')
AddEventHandler('Unique_Report:returnBack', function()
    if not returnCoords then return notify(ReportLan.noReturnPoint) end
    local ped = PlayerPedId()
    DoScreenFadeOut(300); Wait(350)
    SetEntityCoords(ped, returnCoords.x, returnCoords.y, returnCoords.z, false, false, false, false)
    DoScreenFadeIn(400)
    returnCoords = nil
    notify(ReportLan.AdminReturn)
end)

RegisterNetEvent('Unique_Report:toggleFreeze')
AddEventHandler('Unique_Report:toggleFreeze', function()
    isFrozen = not isFrozen
    local ped = PlayerPedId()
    FreezeEntityPosition(ped, isFrozen)
    SetEntityInvincible(ped, isFrozen)
    notify(isFrozen and ReportLan.frozen or ReportLan.unfrozen)
end)

RegisterNetEvent('Unique_Report:spawnAdminCar')
AddEventHandler('Unique_Report:spawnAdminCar', function()
    local model = Client_Config.AdminCar
    local hash  = (type(model) == 'string') and GetHashKey(model) or model

    if not IsModelInCdimage(hash) or not IsModelAVehicle(hash) then
        return notify(_L("Invalid admin car model: ") .. tostring(model))
    end

    if adminCarHandle and DoesEntityExist(adminCarHandle) then
        DeleteEntity(adminCarHandle)
        adminCarHandle = nil
    end

    RequestModel(hash)
    local t = GetGameTimer()
    while not HasModelLoaded(hash) do
        if GetGameTimer() - t > 10000 then return notify(_L("Failed to load the vehicle.")) end
        Wait(10)
    end

    local ped     = PlayerPedId()
    local coords  = GetEntityCoords(ped)
    local heading = GetEntityHeading(ped)

    local veh = CreateVehicle(hash, coords.x, coords.y, coords.z, heading, true, false)
    adminCarHandle = veh

    SetVehicleHasBeenOwnedByPlayer(veh, true)
    SetVehicleNeedsToBeHotwired(veh, false)
    SetVehRadioStation(veh, "OFF")
    SetEntityAsMissionEntity(veh, true, false)
    SetNetworkIdCanMigrate(NetworkGetNetworkIdFromEntity(veh), true)
    SetModelAsNoLongerNeeded(hash)

    TaskWarpPedIntoVehicle(ped, veh, -1)

    if Client_Config.AddKeyAfterSpwanCar and Client_Config.AddKeyAfterSpwanCar ~= "" then
        TriggerServerEvent(Client_Config.AddKeyAfterSpwanCar, GetVehicleNumberPlateText(veh))
    end
end)

AddEventHandler('onResourceStop', function(res)
    if res ~= GetCurrentResourceName() then return end
    if nuiFocusActive then SetNuiFocus(false, false) end
    if adminCarHandle and DoesEntityExist(adminCarHandle) then DeleteEntity(adminCarHandle) end
    if isFrozen then FreezeEntityPosition(PlayerPedId(), false) end
end)

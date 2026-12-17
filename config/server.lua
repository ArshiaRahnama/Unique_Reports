Config_Server = {}

Config_Server.PhoneQuery = 'SELECT `phone` FROM `users` WHERE `identifier` = @id LIMIT 1'

Config_Server.ActiveFeedBack = true

Config_Server.XPFeedBack     = { [1] = 0, [2] = 5, [3] = 15, [4] = 30, [5] = 50 }
Config_Server.XpAfterClose   = 10

Config_Server.afterRestartCleanAllReport = false
Config_Server.autoArchiveAfterDays       = 30

Config_Server.createCooldown  = 60
Config_Server.chatCooldown    = 1
Config_Server.maxOpenPerPlayer = 1

Config_Server.slaWarnMinutes  = 10
Config_Server.slaCheckSeconds = 120

Config_Server.alertToNewReport  = "chat"
Config_Server.alertToNewMessage = "chat"
Config_Server.alertSound        = true

Config_Server.Discord = {
    enabled     = false,
    webhook     = "",
    botName     = "Unique Bot",
    avatar      = "",
    siteUrl     = "https://arshiahub.ir",
    color = {
        create  = 3447003,
        accept  = 15258703,
        close   = 5763719,
        sla     = 15548997,
        rate    = 16766720,
        ban     = 15158332,
        delete  = 10038562,
        archive = 9807270,
    },
    logCreate = true,
    logAccept = true,
    logClose  = true,
    logSLA    = true,
    logChat   = false,
    logRate    = false,   -- player rated an admin
    logBan     = true,    -- report closed with a ban
    logDelete  = true,    -- report deleted
    logArchive = false,   -- report archived
    showIdentifier = true,        -- include the player's license in "New report"
    mentionRole = "",             -- Discord role ID to ping on urgent reports ("" = no ping)
    mentionFromPriority = 4,      -- ping when priority >= this value
}

Config_Server.SpectateEvent = "esx_spectate:spectate"

Config_Server.SteamAPIKey = ""

Config_Server.CommandNameAddXP   = 'addxp'
Config_Server.CommandNameDelXP   = 'delxp'
Config_Server.CommandNameCleanXP = 'cleanxp'
Config_Server.CommandNameShowXP  = 'showxp'

Config_Server.TargetLookback         = 7
Config_Server.AutoPriorityBumpAt     = 3
Config_Server.VoiceCheckRange        = 20.0

Config_Server.RiskBadge = {
    low  = 30,
    med  = 60,
}

Config_Server.Streak = {
    every  = 3,
    amount = 20,
}

Config_Server.RequireDuty = false
Config_Server.DutyKey     = 'aduty'

Config_Server.LegacyEvents = false


Config_Server.Ban = {
    enabled  = false,
    minLevel = 5,
    resource = 'Unique_AdminPanel',
    export   = 'BanPlayer',

    presets = {
        { id = 'rdm',  label = 'RDM',               minutes = 1440, reason = 'RDM (random deathmatch)' },
        { id = 'vdm',  label = 'VDM',               minutes = 720,  reason = 'VDM (vehicle deathmatch)' },
        { id = 'fra',  label = 'Fail RP',           minutes = 180,  reason = 'Fail roleplay' },
        { id = 'tox',  label = 'Toxicity / insults', minutes = 360,  reason = 'Toxic behaviour / insults' },
        { id = 'cheat',label = 'Cheating',          minutes = 0,    reason = 'Cheating (permanent)' },
    },
}

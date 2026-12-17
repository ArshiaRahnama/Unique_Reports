Config_Shared = {}

Config_Shared.ServerName    = "Unique RP"
Config_Shared.ServerSite    = "arshiahub.ir"
Config_Shared.BotName       = "Unique Bot"

Config_Shared.Locale        = "en"

Config_Shared.Framework     = "auto"
Config_Shared.QB_Resource   = "qb-core"
Config_Shared.IdentifierMode = "framework"

Config_Shared.ESX_Export    = "es_extended"
Config_Shared.ESX_Event     = "esx:getSharedObject"

Config_Shared.GroupLevels = { user = 0, helper = 1, mod = 2, admin = 5, superadmin = 8, owner = 17 }

Config_Shared.ChatBridge    = false

Config_Shared.Rank = {

    [1]   = 'SUPPORT',
    [2]   = 'HELPER',
    [3]   = 'SENIOR HELPER',
    [4]   = 'HEAD HELPER',
    [5]   = 'ADMIN',
    [6]   = 'SENIOR ADMIN',
    [7]   = 'HEAD ADMIN',
    [8]   = 'EXECUTIVE ADMIN',
    [9]   = 'ADMIN MANAGEMENT',
    [10]  = 'MODERATOR',
    [11]  = 'MANAGER',
    [16]  = 'MANAGER',
    [17]  = 'OWNER',
    [100] = 'DEVELOPER',
}

-- Activity log (audit trail) shown in the admin panel under "Activity".
Config_Shared.Audit = {
    enabled = true,   -- record report events in the database
    access  = 2,      -- minimum admin level that can open the Activity tab
    keepDays = 90,    -- rows older than this are pruned automatically (0 = keep forever)
    maxRows = 300,    -- most rows one request can return
}

-- Default look of the panel. Players can still change everything with Alt+T
-- unless allowCustomize = false. Leave a value empty ("") to keep the built-in default.
Config_Shared.UI = {
    allowCustomize = true,
    theme   = "obsidian",   -- obsidian | midnight | graphite | plum
    accent  = "gold",       -- gold | ice | emerald | violet | rose | ember
    accentColor = "",       -- any #RRGGBB, overrides accent
    bg      = "aurora",     -- aurora | grid | plain
    glow    = "soft",       -- off | soft | strong
    radius  = "soft",       -- sharp | soft | round
    density = "comfortable",-- compact | comfortable | spacious
    size    = "standard",   -- compact | standard | large
    font    = "md",         -- sm | md | lg
    rail    = "full",       -- full | icons
    bubble  = "gradient",   -- gradient | soft | outline
    sound   = "off",        -- on | off (chime for new reports / replies)
}

Config_Shared.accessToAdminCommand = 1
Config_Shared.accessToAcceptReport = 1
Config_Shared.accessToDelReport    = 5
Config_Shared.accessToArchive      = 1

Config_Shared.AccessToGiveCar      = 1
Config_Shared.AccessToSpect        = 2
Config_Shared.AccessToTeleport     = 2
Config_Shared.AccessToRevive       = 2
Config_Shared.AccessToBring        = 3
Config_Shared.AccessToFreeze       = 3
Config_Shared.AccessToReturn       = 2

Config_Shared.AdminXPAccess        = 100

Config_Shared.Categories = {
    { key = 'rule',    label = _L("Rule violation"),            priority = 3, icon = 'fa-gavel'          },
    { key = 'cheat',   label = _L("Cheating / hacking"),             priority = 4, icon = 'fa-bug-slash'      },
    { key = 'bug',     label = _L("Server bug"),              priority = 2, icon = 'fa-bug'            },
    { key = 'shop',    label = _L("Store purchase"),       priority = 3, icon = 'fa-cart-shopping'  },
    { key = 'stuck',   label = _L("Stuck / lost vehicle"), priority = 2, icon = 'fa-car-burst'     },
    { key = 'quest',   label = _L("Question"),                  priority = 1, icon = 'fa-circle-question'},
    { key = 'help',    label = _L("Help"),              priority = 1, icon = 'fa-hands-helping'  },
    { key = 'other',   label = _L("Other"),            priority = 1, icon = 'fa-ellipsis'       },
}

local uniqueCats = {
    { 'REPORT_COMBAT_LOGOUT', 'Combat Logout',     3 },
    { 'REPORT_KOS',           'K.O.S',             3 },
    { 'REPORT_NCZ_SAFEZONE',  'N.C.Z & Safe Zone', 3 },
    { 'REPORT_POWER_GAMING',  'Power Gaming',      3 },
    { 'REPORT_VDM',           'VDM',               3 },
    { 'REPORT_FEAR_RP',       'Fear Rp',           2 },
    { 'REPORT_SEARCH',        'Search',            2 },
    { 'REPORT_META_GAMING',   'Meta Gaming',       2 },
    { 'REPORT_MIX_IC_OOC',    'MIX IC OOC',        2 },
    { 'REPORT_FAHASHI',       'Fahashi',           3 },
    { 'REPORT_BUG_GLITCH',    'Bug & Glitch',      2 },
    { 'HELP',                 'Soal',              1 },
    { 'REPORT_MORE',          'More',              1 },
}
for _, c in ipairs(uniqueCats) do
    Config_Shared.Categories[#Config_Shared.Categories + 1] = {
        key = 'unique_' .. c[1]:lower(), label = c[2], priority = c[3], icon = 'fa-flag',
        unique = true, uniqueKey = c[1],
    }
end

Config_Shared.Priorities = {
    [1] = { label = _L("Minor"),   color = '#6C7689' },
    [2] = { label = _L("Normal"), color = '#4E8CD9' },
    [3] = { label = _L("High"), color = '#E8A33D' },
    [4] = { label = _L("Urgent"), color = '#D9534F' },
}

Config_Shared.Limits = {
    titleMin = 5,   titleMax = 64,
    infoMin  = 15,  infoMax  = 1000,
    chatMax  = 500,
}

Config_Shared.CannedReplies = {
    { key = 'clip',     label = _L("Request clip"),    text = _L("Please send a clip or screenshot of the incident so we can review it.") },
    { key = 'noissue',  label = _L("No issue found"),  text = _L("We reviewed it and found no issue or violation. If something new happens, report again.") },
    { key = 'escalate', label = _L("Escalate"), text = _L("I escalated this to the senior team; it will be handled soon.") },
    { key = 'wait',     label = _L("Please wait"),      text = _L("We are reviewing it, please wait a few minutes.") },
    { key = 'resolved', label = _L("Resolved"),           text = _L("The issue is resolved. If it happens again, report it.") },
}

function Config_Shared.GetCategory(key)
    for _, c in ipairs(Config_Shared.Categories) do
        if c.key == key then return c end
    end
    return nil
end

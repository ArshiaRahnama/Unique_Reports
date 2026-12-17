Ticket_Config = {}

Ticket_Config.KeyForUser  = ''
Ticket_Config.KeyForAdmin = ''

Ticket_Config.MinPermissionLevel = 1

Ticket_Config.Categories = {
    { id = 'report',  label = _L("Player report"),  icon = '🚩' },
    { id = 'bug',      label = _L("Server bug"),      icon = '🐛' },
    { id = 'payment',  label = _L("Financial / purchase"),   icon = '💳' },
    { id = 'appeal',   label = _L("Punishment appeal"), icon = '⚖️' },
    { id = 'question', label = _L("General question"),    icon = '❓' },
    { id = 'other',    label = _L("Misc."),          icon = '📁' },
}

Ticket_Config.Priorities = {
    { id = 1, label = _L("Low"),  color = '#4ade80' },
    { id = 2, label = _L("Medium"), color = '#facc15' },
    { id = 3, label = _L("High"),   color = '#f87171' },
}

Ticket_Config.Statuses = {
    { id = 'open',        label = _L("Open"),        color = '#38bdf8' },
    { id = 'in_progress',  label = _L("In review"), color = '#facc15' },
    { id = 'closed',       label = _L("Closed"),    color = '#6b7280' },
}

Ticket_Config.DiscordWebhookConvar = 'unique_ticket_webhook'

Ticket_Config.MessageMax = 1000
Ticket_Config.TitleMax   = 120

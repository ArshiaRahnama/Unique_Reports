fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'Unique_Reports'
author 'Arshia Rahnama <https://arshiahub.ir>'
description 'Unique Reports - player reports and ticket desk for FiveM. ESX / QBCore, multi-language (English, Persian), Aurora UI with themes, activity log and Discord alerts.'
version '1.2.0'
repository 'https://github.com/ArshiaRahnama/Unique_Reports'
license 'AGPL-3.0-or-later'

ui_page 'web/index.html'

files {
	'web/index.html',
	'web/**/*.*',
}

shared_scripts {
	'shared/locale.lua',
	'locales/en.lua',
	'locales/fa.lua',
	'config/shared.lua',
	'config/ticket.lua',
	'config/lan.lua',
	'shared/dprint.lua',
}

client_scripts {
	'config/client.lua',
	'client/framework.lua',
	'client/main.lua',
	'client/tickets.lua',
	'client/chat_bridge.lua',
	'client/commands.lua',
}

server_scripts {
	'@oxmysql/lib/MySQL.lua',
	'config/server.lua',
	'server/framework.lua',
	'server/schema_guard.lua',
	'server/functions.lua',
	'server/audit.lua',
	'server/main.lua',
	'server/chat_bridge.lua',
	'server/autoclose.lua',
	'server/tickets.lua',
	'server/extras.lua',
}

dependencies {
	'oxmysql',
}

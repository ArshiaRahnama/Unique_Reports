<div align="center">

<img src="docs/icon.png" width="96" alt="Unique">

# Unique Reports

**Player reports and a ticket desk for FiveM.**
ESX · QBCore · multi-language · Aurora UI · activity log

[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
![FiveM](https://img.shields.io/badge/FiveM-resource-orange)
![Frameworks](https://img.shields.io/badge/framework-ESX%20%7C%20QBCore-success)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Persian-informational)

![Admin queue](docs/screenshots/01-admin-queue.png)

</div>

## Features

- **Report desk** — live queue, accept / chat / close, priorities, SLA warnings, ratings, admin XP and streak bonuses.
- **Admin case view** — chat with the reporter, a case file (title, description, age), target risk meter, grouped one-click actions, shift notes, canned replies.
- **Player progress** — a Submitted → Accepted → Resolved tracker and live chat with the handling admin.
- **Report a player** from a clean in-game form: subject, optional reported-player ID, description. Coordinates and ping are attached automatically.
- **Ticket desk** — general tickets with priorities and statuses, participants, assigned admins, and "create a ticket from a report".
- **Admin tools inside a report** — go to, bring, return, spectate, revive, freeze, give car, voice-proximity check (optional), close + ban (optional).
- **Statistics** — queue stats, average satisfaction, average response time, top admins, monthly leaderboard.
- **Automation** — auto-archive, auto-close of stale reports with a follow-up ticket, Discord webhooks.
- **Aurora UI** — side navigation rail, glass surfaces, live pressure bar, priority badges (never color-only), SLA heat on every row, sortable queue.
- **Activity log** — every create / accept / close / archive / delete / rating / ban / admin action is recorded and browsable in the panel (filter, search, copy as CSV). Old rows are pruned automatically.
- **Appearance settings** (`Alt+T`) — 4 themes (Obsidian, Midnight, Graphite, Plum), 6 accents + any custom color, 3 backgrounds, glow, corners, density, text size, panel size, chat-bubble style, message times, glass blur, animations, sound on new messages, and export / import of your preset. Server owners set the defaults in `Config_Shared.UI`.
- **Keyboard first** — `/` search, `J` / `K` move through the queue, `Enter` accepts, `1`–`6` switch sections, `?` shows all shortcuts.
- **Discord alerts** — new / accepted / closed / SLA, plus optional rated, banned, deleted and archived events, an optional role ping for urgent reports and the option to hide player identifiers.
- **Multi-language, one place** — a language is a single file in `locales/`. English and Persian included; Persian switches the whole UI to RTL.
- **Framework adapter** — works on ESX (Legacy and older essentialmode builds) and QBCore, no code changes needed.
- **Offline-safe** — fonts and icons are bundled, no CDN requests.

| Stats | Report a player |
|---|---|
| ![Stats](docs/screenshots/02-stats.png) | ![New report](docs/screenshots/03-new-report.png) |
| **Admin case view** (`/areport`) | **Player: My report** (`/report`) |
| ![Case](docs/screenshots/06-admin-case.png) | ![My report](docs/screenshots/07-my-report.png) |
| **Activity log** | **Appearance** |
| ![Activity](docs/screenshots/08-activity-log.png) | ![Appearance](docs/screenshots/04-appearance.png) |

**Themes and accents** — Midnight + Ice, Plum + custom pink, Graphite (OLED) + Emerald with icons-only navigation:

![Themes](docs/screenshots/09-themes.png)

<details>
<summary><b>Persian (RTL) screenshots</b></summary>

| Queue | Case view |
|---|---|
| ![](docs/screenshots/fa-01-admin-queue.png) | ![](docs/screenshots/fa-06-admin-case.png) |

| New report | Activity log |
|---|---|
| ![](docs/screenshots/fa-03-new-report.png) | ![](docs/screenshots/fa-08-activity-log.png) |

</details>

## Requirements

- [oxmysql](https://github.com/overextended/oxmysql)
- One framework: **ESX** (`es_extended` or essentialmode) or **QBCore** (`qb-core`)

## Installation

1. Put the folder in `resources/` and name it `Unique_Reports` (any name works, the UI reads it at runtime).
2. Import `sql/reports.sql`, `sql/tickets.sql` and `sql/report_autoclose.sql`. The resource also creates / repairs its tables on start.
3. Add to `server.cfg` (after oxmysql and your framework):
   ```cfg
   ensure oxmysql
   ensure es_extended or essentialmode   # or qb-core
   ensure Unique_Reports
   ```
4. Open `config/shared.lua` and set at least `Locale`, `ServerName` and `GroupLevels`.

Upgrading from the report system of the Unique Admin Panel? Run `sql/migrate_admin_xp_from_users.sql` once to keep admin XP.

## Frameworks

Everything framework-specific lives in `server/framework.lua` and `client/framework.lua`.

| Setting (`config/shared.lua`) | Default | Meaning |
|---|---|---|
| `Framework` | `"auto"` | `"auto"`, `"esx"` or `"qb"`. Auto picks QBCore when `qb-core` is started, otherwise ESX. |
| `QB_Resource` | `"qb-core"` | Resource name of your QBCore core. |
| `ESX_Export` / `ESX_Event` | `"es_extended"` / `"esx:getSharedObject"` | Legacy export, or the old event used by essentialmode. |
| `IdentifierMode` | `"framework"` | `"framework"` = ESX `identifier` / QB `citizenid`. `"license"` = the player's Rockstar license (shared by all characters). |
| `GroupLevels` | see file | Maps a group to a level. ESX Legacy: `xPlayer.getGroup()`. QBCore: permissions checked with `HasPermission`. Old ESX uses `permission_level`. |

**Who is an admin?** Any player whose level is at least `accessToAdminCommand`. Set `Config_Server.RequireDuty = true` to also require an on-duty state (ESX `xPlayer.get(DutyKey)`, QBCore job duty), or provide your own `Config_Server.DutyCheck = function(src) ... end`.

**Player names** are stored by the resource itself in `unique_reports_players`, so it never depends on the column layout of `users` / `players`.

## Languages

Set `Config_Shared.Locale = "en"` (or `"fa"`). Source strings in the code are English; a locale file only translates them.

Add a language:

1. Copy `locales/fa.lua` to `locales/xx.lua` and rename `Locales.fa` to `Locales.xx`.
2. Translate the values. `strings` are server / config texts, `ui` are the panel texts. Set `dir = 'rtl'` for right-to-left languages.
3. Add `'locales/xx.lua'` to `shared_scripts` in `fxmanifest.lua`.
4. Set `Config_Shared.Locale = "xx"`.

Missing keys fall back to English, so partial translations are fine.

## Commands

| Command | Who | Action |
|---|---|---|
| `/report` | player | Report a player / open a ticket |
| `/areport` | admin | Admin queue (bind a key with `Client_Config.KeyForAdmin`) |
| `/tickets` | player | My tickets |
| `/atickets` | admin | Ticket desk |
| `/ar <id>` · `/cr <id>` | admin | Accept / close a report from chat |
| `uq_reports_status` | console | Framework, locale and integration status |

## Configuration

| File | Contents |
|---|---|
| `config/shared.lua` | language, framework, access levels, categories, priorities, limits, canned replies, `UI` defaults, `Audit` (activity log) |
| `config/server.lua` | cooldowns, SLA, auto-close, Discord, XP, duty, ban integration, spectate event |
| `config/client.lua` | commands, keys, admin vehicle, spectate / revive events |
| `config/ticket.lua` | ticket categories, priorities, statuses, limits |
| `config/lan.lua` | server messages (translated through `locales/`) |

**Panel defaults** — `Config_Shared.UI` sets the theme, accent (or an exact `accentColor`), background, glow, corners, density, size, text size, navigation, bubble style and sound for everyone who has not chosen their own. Set `allowCustomize = false` to hide the appearance button and lock the look.

**Activity log** — `Config_Shared.Audit` = `{ enabled, access, keepDays, maxRows }`. `access` is the minimum admin level that sees the *Activity* tab; `keepDays = 0` keeps rows forever.

**Discord** — `Config_Server.Discord` has a toggle per event (`logCreate`, `logAccept`, `logClose`, `logSLA`, `logChat`, `logRate`, `logBan`, `logDelete`, `logArchive`), `mentionRole` + `mentionFromPriority` to ping a role on urgent reports, and `showIdentifier` to keep licenses out of the channel.

**Close + ban** is off by default. Enable `Config_Server.Ban` and point it to a ban export (called as `exports[resource][export](targetSource, reason, adminSource)`) or set a `handler(adminSrc, targetSrc, preset)` function.

**Spectate / revive** buttons trigger events from your own scripts: set `SpectateEvent` and `ReviveEvent`.

**In-chat report form** (`Config_Shared.ChatBridge = true`) is optional and needs a chat resource that understands the `chat:*` events used by `client/chat_bridge.lua`. Leave it `false` to use the built-in panel.

## Developer API

```lua
-- server
exports['Unique_Reports']:GetReports()
exports['Unique_Reports']:IsOnDutyAdmin(source)
AddEventHandler('Unique_Reports:ReportClosed', function(reporterSrc, reportId, closerName, openedAt) end)

-- client
exports['Unique_Reports']:OpenReportPanel()
exports['Unique_Reports']:OpenAdminPanel()
exports['Unique_Reports']:OpenMyTickets()
```

## Database

`reports`, `tickets`, `ticket_messages`, `ticket_participants`, `ticket_admins`, `unique_reports_players`, `admin_report_ratings`, `admin_report_response_times`, `admin_xp_log`, `admin_streak_state`, `report_autoclose_log`, `unique_reports_audit` (activity log, created automatically).

## Notes

- The UI was checked in a headless browser and the Lua code was syntax-checked and smoke-tested against mocked ESX and QBCore objects. It has not been run inside a FiveM client — please test on a development server first.
- QBCore support covers identification, names, permissions, duty and notifications. Revive / spectate / vehicle-key events differ between QB scripts, so set them in the config.

## License

[GNU Affero General Public License v3.0](LICENSE). If you run a modified version on a server, the AGPL requires you to offer its source to the users of that server.

---

<div align="center">

Made by **Arshia Rahnama** · [arshiahub.ir](https://arshiahub.ir) · [GitHub](https://github.com/ArshiaRahnama)

</div>

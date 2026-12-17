Rep = Rep or {}

function Rep.ESX() return UQ.Core() end

function Rep.Ready() return UQ.Ready() end

function Rep.GetPlayer(src) return UQ.GetPlayer(src) end

function Rep.GetPlayerByIdentifier(identifier)
    if not identifier or identifier == '' then return nil end
    for _, src in ipairs(UQ.Sources()) do
        local xP = UQ.GetPlayer(src)
        if xP and xP.identifier == identifier then return xP end
    end
    return nil
end

function Rep.GetPlayerSources() return UQ.Sources() end

function Rep.GetIdentifier(src)
    local xP = Rep.GetPlayer(src)
    if xP and xP.identifier then return xP.identifier end
    local ids = GetPlayerIdentifiers(src)
    return ids and ids[1] or nil
end

function Rep.GetPermission(src)
    local xP = Rep.GetPlayer(src)
    if not xP then return -1 end
    return UQ.Level(xP)
end

function Rep.GetName(src)
    local xP = Rep.GetPlayer(src)
    if xP and xP.name then return xP.name end
    return GetPlayerName(src) or ("ID " .. tostring(src))
end

function Rep.GetRankName(perm)
    return Config_Shared.Rank[tonumber(perm) or -1] or 'Player'
end

function Rep.HasAccess(src, requiredLevel)
    return Rep.GetPermission(src) >= (tonumber(requiredLevel) or 0)
end

function Rep.Access(src, requiredLevel, cb)
    cb(Rep.HasAccess(src, requiredLevel))
end

function serverAceess(source, requiredLevel, callback)
    Rep.Access(source, requiredLevel, callback)
end

function Rep.Notify(playerId, message, kind)
    playerId = tonumber(playerId)
    if not playerId or playerId <= 0 or not message then return end

    local mode = kind or Config_Server.alertToNewMessage

    if mode == "notif" or mode == "both" then
        TriggerClientEvent('Unique_Reports:toast', playerId, message)
    end
    if mode ~= "notif" then
        TriggerClientEvent('chat:addMessage', playerId, {
            color = { 232, 163, 61 },
            multiline = true,
            args = { ReportLan.prefix, message }
        })
    end
end

function SendNotif(playerId, message)
    Rep.Notify(playerId, message)
end

function Rep.NotifyAllAdmins(message, minLevel)
    minLevel = minLevel or 1
    for _, src in ipairs(Rep.GetPlayerSources()) do
        if Rep.GetPermission(src) >= minLevel then
            Rep.Notify(src, message, Config_Server.alertToNewReport)
        end
    end
end

function Rep.PushToAdmins(eventName, ...)
    for _, src in ipairs(Rep.GetPlayerSources()) do
        if Rep.GetPermission(src) >= Config_Shared.accessToAdminCommand then
            TriggerClientEvent(eventName, src, ...)
        end
    end
end

function Rep.RefreshAdminLists()
    Rep.PushToAdmins('Unique_Report:refreshList')
end

function UpdateAllReport() Rep.RefreshAdminLists() end
function SendNotifToAllAdmin() Rep.NotifyAllAdmins(ReportLan.newReprot) end

function Rep.Clean(str, maxLen)
    if type(str) ~= 'string' then return nil end
    str = str:gsub('[\0\1-\8\11\12\14-\31\127]', '')
    str = str:gsub('^%s+', ''):gsub('%s+$', '')
    if maxLen and #str > maxLen then

        local cut = maxLen
        while cut > 0 do
            local b = str:byte(cut + 1)
            if not b or b < 128 or b > 191 then break end
            cut = cut - 1
        end
        str = str:sub(1, cut)
    end
    if str == '' then return nil end
    return str
end

function Rep.Len(str)
    if type(str) ~= 'string' then return 0 end
    local _, count = str:gsub('[^\128-\191]', '')
    return count
end

local cooldowns = {}

function Rep.CheckCooldown(identifier, kind, seconds)
    if not identifier or not seconds or seconds <= 0 then return true, 0 end
    cooldowns[identifier] = cooldowns[identifier] or {}
    local last = cooldowns[identifier][kind] or 0
    local elapsed = os.time() - last
    if elapsed < seconds then
        return false, seconds - elapsed
    end
    return true, 0
end

function Rep.TouchCooldown(identifier, kind)
    if not identifier then return end
    cooldowns[identifier] = cooldowns[identifier] or {}
    cooldowns[identifier][kind] = os.time()
end

AddEventHandler('playerDropped', function()
    local src = source
    local id = Rep.GetIdentifier(src)
    if id then cooldowns[id] = nil end
end)

function Rep.GetXP(identifier)
    if not identifier then return 0 end
    local rows = MySQL.Sync.fetchAll('SELECT `xp` FROM `unique_reports_players` WHERE `identifier` = @id', { ['@id'] = identifier })
    if rows and rows[1] then return tonumber(rows[1].xp) or 0 end
    return 0
end

function Rep.SetXP(identifier, value)
    if not identifier then return end
    if value < 0 then value = 0 end
    MySQL.Async.execute(
        'INSERT INTO `unique_reports_players` (`identifier`, `xp`) VALUES (@id, @xp) ON DUPLICATE KEY UPDATE `xp` = @xp',
        { ['@id'] = identifier, ['@xp'] = math.floor(value) })
end

function Rep.AddXP(identifier, amount, reason)
    amount = tonumber(amount) or 0
    if amount == 0 then return end
    Rep.SetXP(identifier, Rep.GetXP(identifier) + amount)

    MySQL.Async.execute(
        "INSERT INTO admin_xp_log (identifier, amount, reason, created_at) VALUES (@id, @amt, @reason, @now)",
        { ['@id'] = identifier, ['@amt'] = amount, ['@reason'] = reason or 'manual', ['@now'] = os.time() })
end

function UNIQUE_GET_ADMIN_XP(playerId)
    local id = Rep.GetIdentifier(playerId); if not id then return 0 end
    return Rep.GetXP(id)
end
function UNIQUE_ADD_ADMIN_XP(playerId, amount)
    local id = Rep.GetIdentifier(playerId); if not id then return false end
    Rep.AddXP(id, amount, 'command:addxp'); return true
end
function UNIQUE_REMOVE_ADMIN_XP(playerId, amount)
    local id = Rep.GetIdentifier(playerId); if not id then return false end
    Rep.AddXP(id, -(tonumber(amount) or 0), 'command:delxp'); return true
end
function UNIQUE_CLEAN_ADMIN_XP(playerId)
    local id = Rep.GetIdentifier(playerId); if not id then return false end
    Rep.SetXP(id, 0); return true
end

PNG_GET_ADMIN_XP    = UNIQUE_GET_ADMIN_XP
PNG_ADD_ADMIN_XP    = UNIQUE_ADD_ADMIN_XP
PNG_REMOVE_ADMIN_XP = UNIQUE_REMOVE_ADMIN_XP
PNG_CLEAN_ADMIN_XP  = UNIQUE_CLEAN_ADMIN_XP

function Rep.GetChat(reportId)
    local rows = MySQL.Sync.fetchAll("SELECT chat FROM reports WHERE ID = @id",
        { ['@id'] = reportId })
    if rows and rows[1] and rows[1].chat then
        local ok, decoded = pcall(json.decode, rows[1].chat)
        if ok and type(decoded) == 'table' then
            table.sort(decoded, function(a, b) return (a.msgid or 0) < (b.msgid or 0) end)
            return decoded
        end
    end
    return {}
end

function Rep.AddChat(reportId, who, text, authorName)
    text = Rep.Clean(text, Config_Shared.Limits.chatMax * 4)
    if not text then return false end

    local chat = Rep.GetChat(reportId)
    local maxId = 0
    for _, m in ipairs(chat) do
        if (m.msgid or 0) > maxId then maxId = m.msgid end
    end

    chat[#chat + 1] = {
        msgid = maxId + 1,
        user  = who,
        name  = authorName,
        text  = text,
        at    = os.time(),
    }

    MySQL.Async.execute("UPDATE reports SET chat = @chat WHERE ID = @id", {
        ['@chat'] = json.encode(chat),
        ['@id']   = reportId,
    })
    return true
end

function GetChatMessages(id) return Rep.GetChat(id) end
function SaveChatMessage(id, user, text) return Rep.AddChat(id, user, text) end

function Rep.GetReport(reportId)
    reportId = tonumber(reportId)
    if not reportId then return nil end
    local rows = MySQL.Sync.fetchAll("SELECT * FROM reports WHERE ID = @id",
        { ['@id'] = reportId })
    return rows and rows[1] or nil
end

function GetReportById(id) return Rep.GetReport(id) end

local avatarCache = {}

function Rep.GetAvatar(identifier, cb)
    local fallback = "./img/self.png"
    if not identifier or type(identifier) ~= 'string' or not identifier:find('steam:') then
        return cb(fallback)
    end
    if avatarCache[identifier] then return cb(avatarCache[identifier]) end

    local key = Config_Server.SteamAPIKey
    if not key or key == "" then return cb(fallback) end

    local steamID = identifier:gsub("steam:", "")

    local url = ("https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=%s&steamids=%s")
        :format(key, steamID)

    PerformHttpRequest(url, function(status, body)
        if status ~= 200 or not body then return cb(fallback) end
        local ok, data = pcall(json.decode, body)
        local url2 = ok and data and data.response and data.response.players
            and data.response.players[1] and data.response.players[1].avatarfull
        if url2 then
            avatarCache[identifier] = url2
            return cb(url2)
        end
        cb(fallback)
    end, 'GET', '', {})
end

function GetSteamAvatarByIdentifier(id, cb) Rep.GetAvatar(id, cb) end

local function discordSend(embed, content)
    local d = Config_Server.Discord
    if not d.enabled or not d.webhook or d.webhook == "" then return end

    local payload = {
        username   = d.botName or Config_Shared.BotName,
        avatar_url = (d.avatar ~= "" and d.avatar) or nil,
        content    = content,
        allowed_mentions = content and { parse = { 'roles' } } or nil,
        embeds     = { embed },
    }

    PerformHttpRequest(d.webhook, function() end, 'POST',
        json.encode(payload), { ['Content-Type'] = 'application/json' })
end

local function embedBase(title, color, fields, description)
    return {
        title       = title,
        description = description,
        color       = color,
        fields      = fields,
        footer      = {
            text = ("%s • %s"):format(Config_Shared.ServerName, Config_Shared.ServerSite)
        },
        timestamp   = os.date("!%Y-%m-%dT%H:%M:%SZ"),
    }
end

function Rep.LogCreate(report, playerName, playerId, identifier)
    local d = Config_Server.Discord
    if not d.logCreate then return end
    local cat = Config_Shared.GetCategory(report.category)
    local pr  = Config_Shared.Priorities[tonumber(report.priority) or 1]

    local fields = {
        { name = _L("Title"),    value = report.title or "-",                    inline = false },
        { name = _L("Subject"),    value = (cat and cat.label) or report.category or "-", inline = true },
        { name = _L("Priority"),   value = (pr and pr.label) or "-",               inline = true },
        { name = _L("Player"),   value = ("%s (ID %s)"):format(playerName or "?", playerId or "?"), inline = true },
    }
    if d.showIdentifier ~= false then
        fields[#fields + 1] = { name = _L("ID"), value = ("`%s`"):format(identifier or "?"), inline = false }
    end

    local ping
    local role = tostring(d.mentionRole or "")
    if role ~= "" and (tonumber(report.priority) or 1) >= (tonumber(d.mentionFromPriority) or 4) then
        ping = ("<@&%s>"):format(role)
    end

    discordSend(embedBase((_L("New report  #%s")):format(report.ID), d.color.create, fields, report.sub), ping)
end

-- Optional Discord alerts for the rarer events (called from Rep.Audit).
local EXTRA = {
    rate    = { flag = 'logRate',    color = 'rate',    title = "Report #%s rated" },
    ban     = { flag = 'logBan',     color = 'ban',     title = "Report #%s closed with a ban" },
    delete  = { flag = 'logDelete',  color = 'delete',  title = "Report #%s deleted" },
    archive = { flag = 'logArchive', color = 'archive', title = "Report #%s archived" },
}

function Rep.LogExtra(kind, actor, reportId, detail, target)
    local d = Config_Server.Discord
    local e = EXTRA[kind]
    if not (d and e and d[e.flag]) then return end
    local fields = { { name = _L("Admin"), value = actor or "-", inline = true } }
    if target and target ~= "" then fields[#fields + 1] = { name = _L("Player"), value = target, inline = true } end
    discordSend(embedBase((_L(e.title)):format(reportId or "?"), (d.color or {})[e.color] or 9807270, fields,
        (detail and detail ~= "") and detail or nil))
end

function Rep.LogAccept(reportId, adminName, adminPerm, waitedSeconds)
    local d = Config_Server.Discord
    if not d.logAccept then return end
    discordSend(embedBase((_L("Report #%s accepted")):format(reportId), d.color.accept, {
        { name = _L("Admin"),         value = ("%s (%s)"):format(adminName, Rep.GetRankName(adminPerm)), inline = true },
        { name = _L("Wait time"),   value = Rep.HumanTime(waitedSeconds),  inline = true },
    }))
end

function Rep.LogClose(reportId, adminName, totalSeconds, messageCount)
    local d = Config_Server.Discord
    if not d.logClose then return end
    discordSend(embedBase((_L("Report #%s closed")):format(reportId), d.color.close, {
        { name = _L("Admin"),        value = adminName or "-",                inline = true },
        { name = _L("Handling time"),   value = Rep.HumanTime(totalSeconds),     inline = true },
        { name = _L("Message count"),   value = tostring(messageCount or 0),     inline = true },
    }))
end

function Rep.LogSLA(reportId, minutes, title)
    local d = Config_Server.Discord
    if not d.logSLA then return end
    discordSend(embedBase((_L("Report #%s is unanswered")):format(reportId), d.color.sla, {
        { name = _L("Wait duration"), value = (_L("%d min")):format(minutes), inline = true },
        { name = _L("Title"),      value = title or "-",                 inline = false },
    }, _L("No admin has accepted this report yet.")))
end

function Rep.LogChat(reportId, who, name, text)
    local d = Config_Server.Discord
    if not d.logChat then return end
    discordSend(embedBase((_L("Message in report #%s")):format(reportId), d.color.create, {
        { name = who == 'admin' and _L("Admin") or _L("Player"), value = name or "-", inline = true },
    }, text))
end

function Rep.HumanTime(seconds)
    seconds = tonumber(seconds) or 0
    if seconds < 60 then return (_L("%d sec")):format(seconds) end
    if seconds < 3600 then return (_L("%d min")):format(math.floor(seconds / 60)) end
    if seconds < 86400 then
        return (_L("%d h %d min")):format(math.floor(seconds / 3600), math.floor((seconds % 3600) / 60))
    end
    return (_L("%d days")):format(math.floor(seconds / 86400))
end

function Rep.RiskFor(identifier, cb)
    if not identifier or type(GetRiskScoreForIdentifier) ~= 'function' then
        return cb(nil)
    end
    local ok = pcall(GetRiskScoreForIdentifier, identifier, cb)
    if not ok then cb(nil) end
end

function Rep.FlaggedIdentifiers(identifiers, cb)
    local list = {}
    local seen = {}
    for _, id in ipairs(identifiers) do
        if id and id ~= '' and not seen[id] then seen[id] = true; list[#list + 1] = id end
    end
    if #list == 0 then return cb({}) end

    local placeholders, params = {}, {}
    for i, id in ipairs(list) do
        placeholders[i] = '@id' .. i
        params['@id' .. i] = id
    end

    MySQL.Async.fetchAll(
        ("SELECT identifier FROM admin_player_flags WHERE identifier IN (%s)"):format(table.concat(placeholders, ',')),
        params,
        function(rows)
            local out = {}
            for _, r in ipairs(rows or {}) do out[r.identifier] = true end
            cb(out)
        end)
end

function Rep.TargetReportCount(targetIdentifier, excludeReportId, days, cb)
    if not targetIdentifier then return cb(0) end
    local cutoff = os.time() - ((tonumber(days) or Config_Server.TargetLookback or 7) * 86400)
    MySQL.Async.fetchScalar(
        "SELECT COUNT(*) FROM reports WHERE target_identifier = @tid AND created_at >= @cut AND ID != @exclude",
        { ['@tid'] = targetIdentifier, ['@cut'] = cutoff, ['@exclude'] = tonumber(excludeReportId) or 0 },
        function(n) cb(tonumber(n) or 0) end)
end

function Rep.SetAdminNote(reportId, note)
    note = Rep.Clean(note, 2000)
    MySQL.Async.execute("UPDATE reports SET admin_note = @note WHERE ID = @id",
        { ['@note'] = note, ['@id'] = tonumber(reportId) })
    return note
end

function Rep.RecomputeStreak(adminIdentifier, cb)
    if not adminIdentifier then return cb(0, false) end

    MySQL.Async.fetchAll([[
        SELECT DATE(FROM_UNIXTIME(closed_at)) AS d, MIN(rating) AS min_rating
        FROM reports
        WHERE admin = @a AND status IN ('close','archive') AND rating > 0 AND closed_at > 0
        GROUP BY DATE(FROM_UNIXTIME(closed_at))
        ORDER BY d DESC
        LIMIT 60
    ]], { ['@a'] = adminIdentifier }, function(rows)
        rows = rows or {}

        local streak = 0
        local cursor = os.date('*t')
        cursor = os.time({ year = cursor.year, month = cursor.month, day = cursor.day })

        local byDate = {}
        for _, r in ipairs(rows) do byDate[r.d] = tonumber(r.min_rating) end

        for i = 0, 59 do
            local dayStr = os.date('%Y-%m-%d', cursor - (i * 86400))
            local minRating = byDate[dayStr]
            if minRating == nil then

                if i == 0 then goto continue end
                break
            elseif minRating < 3 then
                break
            else
                streak = streak + 1
            end
            ::continue::
        end

        MySQL.Async.fetchAll("SELECT last_bonus_streak FROM admin_streak_state WHERE identifier = @id",
            { ['@id'] = adminIdentifier }, function(stateRows)
                local lastBonus = (stateRows and stateRows[1] and tonumber(stateRows[1].last_bonus_streak)) or 0
                local every = (Config_Server.Streak and Config_Server.Streak.every) or 3

                local milestone = streak > 0 and streak % every == 0 and streak or nil
                local earnedBonus = milestone and milestone > lastBonus

                MySQL.Async.execute([[
                    INSERT INTO admin_streak_state (identifier, current_streak, last_bonus_streak, updated_at)
                    VALUES (@id, @cur, @lb, @now)
                    ON DUPLICATE KEY UPDATE current_streak = @cur, last_bonus_streak = @lb, updated_at = @now
                ]], {
                    ['@id']  = adminIdentifier,
                    ['@cur'] = streak,
                    ['@lb']  = earnedBonus and milestone or lastBonus,
                    ['@now'] = os.time(),
                })

                cb(streak, earnedBonus)
            end)
    end)
end

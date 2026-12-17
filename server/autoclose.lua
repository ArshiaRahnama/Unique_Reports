Config_Server.autoCloseMinutes      = Config_Server.autoCloseMinutes      or 30
Config_Server.autoCloseCheckSeconds = Config_Server.autoCloseCheckSeconds or 60
Config_Server.autoCloseNotifyLevel  = Config_Server.autoCloseNotifyLevel  or 3

local function autoCloseEmbed(reportId, minutes, title, category)
    local d = Config_Server.Discord
    return {
        title       = (_L("⛔ Report #%s was auto-closed without a response")):format(reportId),
        description = _L("No admin accepted this report within the allowed time."),
        color       = d.color and d.color.sla or 15548997,
        fields = {
            { name = _L("Title / category"), value = (title or '-') .. ' / ' .. (category or '-'), inline = false },
            { name = _L("Wait duration"),   value = (_L("%d min")):format(minutes), inline = true },
        },
        footer = { text = d.siteUrl or '' },
    }
end

function Rep.LogAutoClose(reportId, minutes, title, category)
    local d = Config_Server.Discord
    if not d or not d.enabled or not d.logSLA or not d.webhook or d.webhook == '' then return end
    PerformHttpRequest(d.webhook, function() end, 'POST',
        json.encode({ username = d.botName, avatar_url = d.avatar, embeds = { autoCloseEmbed(reportId, minutes, title, category) } }),
        { ['Content-Type'] = 'application/json' })
end

CreateThread(function()
    while true do
        Wait(Config_Server.autoCloseCheckSeconds * 1000)

        if Rep.Ready() and Config_Server.autoCloseMinutes > 0 then
            local cutoff = os.time() - (Config_Server.autoCloseMinutes * 60)

            local rows = MySQL.Sync.fetchAll(
                "SELECT ID, title, category, identifier, created_at FROM reports WHERE status = 'pending' AND created_at < @cut",
                { ['@cut'] = cutoff })

            for _, r in ipairs(rows or {}) do
                local minutesOpen = math.floor((os.time() - (tonumber(r.created_at) or os.time())) / 60)
                local closedAt = os.time()
                Rep.Audit('autoclose', 'System', r.ID, (_L("No answer in %d min")):format(minutesOpen))

                MySQL.Async.execute([[
                    UPDATE reports SET status = 'close', closed_at = @closed,
                           admin = NULL, admin_name = 'System (Auto-Close)',
                           admin_note = @note
                    WHERE ID = @id
                ]], {
                    ['@id']     = r.ID,
                    ['@closed'] = closedAt,
                    ['@note']   = (_L("Auto-closed: no admin accepted this report within %d minutes.")):format(minutesOpen),
                })

                local ticketOk = pcall(function()
                    MySQL.Async.insert([[
                        INSERT INTO `tickets`
                            (`title`,`category`,`priority`,`status`,`creator_identifier`,`creator_name`,`source_report_id`,`created_at`,`updated_at`)
                        VALUES (@title,'report',3,'open',@ident,@name,@rid,@t,@t)
                    ]], {
                        ['@title'] = (_L("Auto follow-up: report #%s was closed without a response")):format(r.ID),
                        ['@ident'] = r.identifier,
                        ['@name']  = _L("Unknown"),
                        ['@rid']   = r.ID,
                        ['@t']     = closedAt,
                    }, function(insertId)
                        local ticketId = tonumber(insertId) or 0
                        if ticketId == 0 then ticketId = nil end

                        if ticketId then
                            if r.identifier then
                                MySQL.Async.execute(
                                    'INSERT IGNORE INTO `ticket_participants` (`ticket_id`,`identifier`,`name`,`role`,`added_by`,`added_at`) VALUES (@t,@i,\'Unknown\',\'creator\',\'System (Auto-Close)\',@c)',
                                    { ['@t'] = ticketId, ['@i'] = r.identifier, ['@c'] = closedAt })
                            end
                            MySQL.Async.execute(
                                'INSERT INTO `ticket_messages` (`ticket_id`,`identifier`,`name`,`is_admin`,`is_system`,`message`,`created_at`) VALUES (@t,NULL,\'System\',1,1,@m,@c)',
                                { ['@t'] = ticketId, ['@m'] = (_L("Report #%s (%s) was auto-closed after %d minutes without a response and this ticket was created for follow-up.")):format(r.ID, r.category or r.title or '-', minutesOpen), ['@c'] = closedAt })
                        end

                        Rep.NotifyAllAdmins(
                            (_L("⛔ Report #%s was auto-closed after %d minutes without follow-up.")):format(r.ID, minutesOpen), 1)

                        Rep.NotifyAllAdmins(
                            (ticketId
                                and _L("🔺 High-rank notice: report #%s (%s) was closed without a response - a follow-up ticket (#%d) was created for you.")
                                or  _L("🔺 High-rank notice: report #%s (%s) was closed without a response - please follow up."))
                                :format(r.ID, r.category or r.title or '-', ticketId or 0),
                            Config_Server.autoCloseNotifyLevel)
                    end)
                end)
                if not ticketOk then

                    Rep.NotifyAllAdmins(
                        (_L("⛔ Report #%s was auto-closed after %d minutes without follow-up.")):format(r.ID, minutesOpen), 1)
                    Rep.NotifyAllAdmins(
                        (_L("🔺 High-rank notice: report #%s (%s) was closed without a response - please follow up.")):format(r.ID, r.category or r.title or '-'),
                        Config_Server.autoCloseNotifyLevel)
                end

                MySQL.Async.execute([[
                    INSERT INTO report_autoclose_log
                        (report_id, title, category, reporter_identifier, minutes_open, closed_at)
                    VALUES (@id, @title, @cat, @ident, @mins, @closed)
                ]], {
                    ['@id']     = r.ID,
                    ['@title']  = r.title,
                    ['@cat']    = r.category,
                    ['@ident']  = r.identifier,
                    ['@mins']   = minutesOpen,
                    ['@closed'] = closedAt,
                })

                Rep.LogAutoClose(r.ID, minutesOpen, r.title, r.category)
                Rep.RefreshAdminLists()

                dprint((_L("^1[Unique Report]^0 Report #%s was auto-closed after %d minutes without follow-up."))
                    :format(r.ID, minutesOpen))
            end
        end
    end
end)

dprint('^2[Unique Reports]^0 Report auto-close guard loaded (server/report_autoclose.lua) - ' ..
    ('timeout: %d minutes, senior-notify level: %d.'):format(Config_Server.autoCloseMinutes or 30, Config_Server.autoCloseNotifyLevel or 3))

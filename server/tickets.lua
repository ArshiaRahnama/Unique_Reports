local function now() return os.time() end

local function getIdentifier(src)
    local xPlayer = UQ.GetPlayer(src)
    if xPlayer then return xPlayer.identifier end

    for _, id in ipairs(GetPlayerIdentifiers(src) or {}) do
        if id:find('license:') then return id end
    end
    return nil
end

local function getName(src)
    local xPlayer = UQ.GetPlayer(src)
    if xPlayer and xPlayer.getName then
        local ok, n = pcall(function() return xPlayer.getName() end)
        if ok and n and n ~= '' then return n end
    end
    return GetPlayerName(src) or ('id:' .. tostring(src))
end

local function isTicketAdmin(src)
    local xPlayer = UQ.GetPlayer(src)
    if not xPlayer then return false end
    if UQ.Level(xPlayer) < Ticket_Config.MinPermissionLevel then return false end
    if Config_Server.RequireDuty then return UQ.IsOnDuty(src) end
    return true
end

local function toast(src, variant, title, lines)
    UQ.Notify(src, title, lines)
end

local function clean(str, maxLen)
    if type(str) ~= 'string' then return nil end
    str = str:gsub('^%s+', ''):gsub('%s+$', '')
    if str == '' then return nil end
    if #str > maxLen then str = str:sub(1, maxLen) end
    return str
end

local function pushDiscord(embed)
    local hook = GetConvar(Ticket_Config.DiscordWebhookConvar, '')
    if hook == '' then return end
    PerformHttpRequest(hook, function() end, 'POST', json.encode({ embeds = { embed } }),
        { ['Content-Type'] = 'application/json' })
end

local function logSystemMessage(ticketId, text)
    MySQL.Async.execute(
        'INSERT INTO `ticket_messages` (`ticket_id`,`identifier`,`name`,`is_admin`,`is_system`,`message`,`created_at`) VALUES (@t,@i,@n,1,1,@m,@c)',
        { ['@t'] = ticketId, ['@i'] = nil, ['@n'] = 'System', ['@m'] = text, ['@c'] = now() })
end

local function notifyAllAdmins(variant, title, lines)
    for _, src in ipairs(UQ.Sources()) do
        if isTicketAdmin(src) then
            toast(src, variant, title, lines)
        end
    end
end

local function ticketSummaryRow(row)
    return {
        id        = row.id,
        title     = row.title,
        category  = row.category,
        priority  = tonumber(row.priority) or 1,
        status    = row.status,
        creator   = { identifier = row.creator_identifier, name = row.creator_name },
        sourceReportId = row.source_report_id,
        createdAt = tonumber(row.created_at) or 0,
        updatedAt = tonumber(row.updated_at) or 0,
        closedAt  = tonumber(row.closed_at) or 0,
        closedBy  = row.closed_by,
    }
end

local function fetchTicket(id)
    local rows = MySQL.Sync.fetchAll('SELECT * FROM `tickets` WHERE `id` = @id', { ['@id'] = id })
    return rows and rows[1] or nil
end

local function fetchParticipants(id)
    return MySQL.Sync.fetchAll(
        'SELECT `identifier`,`name`,`role`,`added_by`,`added_at` FROM `ticket_participants` WHERE `ticket_id` = @id ORDER BY `added_at` ASC',
        { ['@id'] = id }) or {}
end

local function fetchAssignedAdmins(id)
    return MySQL.Sync.fetchAll(
        'SELECT `identifier`,`name`,`assigned_by`,`assigned_at` FROM `ticket_admins` WHERE `ticket_id` = @id ORDER BY `assigned_at` ASC',
        { ['@id'] = id }) or {}
end

local function fetchMessages(id)
    return MySQL.Sync.fetchAll(
        'SELECT `identifier`,`name`,`is_admin`,`is_system`,`message`,`created_at` FROM `ticket_messages` WHERE `ticket_id` = @id ORDER BY `created_at` ASC',
        { ['@id'] = id }) or {}
end

local function broadcastTicketUpdate(id)
    local t = fetchTicket(id)
    if not t then return end
    local detail = {
        ticket       = ticketSummaryRow(t),
        participants = fetchParticipants(id),
        admins       = fetchAssignedAdmins(id),
        messages     = fetchMessages(id),
    }
    for _, src in ipairs(UQ.Sources()) do
        local ident = getIdentifier(src)
        if ident then
            local isParticipant = ident == t.creator_identifier
            if not isParticipant then
                for _, p in ipairs(detail.participants) do
                    if p.identifier == ident then isParticipant = true break end
                end
            end
            local isAssigned = false
            if isTicketAdmin(src) then
                for _, a in ipairs(detail.admins) do
                    if a.identifier == ident then isAssigned = true break end
                end
            end
            if isParticipant or isAssigned or isTicketAdmin(src) then
                TriggerClientEvent('Unique_Ticket:push', src, id, detail)
            end
        end
    end
end

RegisterServerCallbackSafe('Unique_Ticket:create', function(source, cb, payload)
    payload = payload or {}
    local title = clean(payload.title, Ticket_Config.TitleMax)
    local message = clean(payload.message, Ticket_Config.MessageMax)
    if not title or not message then
        return cb({ r = false, msg = _L("Title and description cannot be empty.") })
    end
    local category = payload.category or 'other'
    local valid = false
    for _, c in ipairs(Ticket_Config.Categories) do if c.id == category then valid = true break end end
    if not valid then category = 'other' end

    local priority = tonumber(payload.priority) or 1
    local validPrio = false
    for _, p in ipairs(Ticket_Config.Priorities) do if p.id == priority then validPrio = true break end end
    if not validPrio then priority = 1 end

    local identifier, name = getIdentifier(source), getName(source)
    if not identifier then return cb({ r = false, msg = _L("Could not identify your account.") }) end

    MySQL.Async.insert(
        'INSERT INTO `tickets` (`title`,`category`,`priority`,`status`,`creator_identifier`,`creator_name`,`created_at`,`updated_at`) VALUES (@title,@cat,@prio,\'open\',@ident,@name,@t,@t)',
        { ['@title'] = title, ['@cat'] = category, ['@prio'] = priority, ['@ident'] = identifier, ['@name'] = name, ['@t'] = now() },
        function(insertId)
            local id = tonumber(insertId) or 0
            if id == 0 then return cb({ r = false, msg = _L("Database error.") }) end

            MySQL.Async.execute(
                'INSERT INTO `ticket_participants` (`ticket_id`,`identifier`,`name`,`role`,`added_by`,`added_at`) VALUES (@t,@i,@n,\'creator\',@i,@c)',
                { ['@t'] = id, ['@i'] = identifier, ['@n'] = name, ['@c'] = now() })

            MySQL.Async.execute(
                'INSERT INTO `ticket_messages` (`ticket_id`,`identifier`,`name`,`is_admin`,`message`,`created_at`) VALUES (@t,@i,@n,0,@m,@c)',
                { ['@t'] = id, ['@i'] = identifier, ['@n'] = name, ['@m'] = message, ['@c'] = now() })

            notifyAllAdmins('warn', _L("New ticket"), { ('#%d - %s'):format(id, title), _L("From: ") .. name })
            pushDiscord({ title = _L("🎫 New ticket #") .. id, description = title, color = 0x38bdf8,
                fields = { { name = _L("Player"), value = name, inline = true }, { name = _L("Category"), value = category, inline = true } } })

            cb({ r = true, id = id })
        end)
end)

RegisterServerCallbackSafe('Unique_Ticket:createFromReport', function(source, cb, reportId)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    local ok, reports = pcall(function() return exports[UQ.RES]:GetReports() end)
    local rep = ok and reports and reports[tostring(reportId)] or nil
    if not rep then

        local row = MySQL.Sync.fetchAll(
            'SELECT `ID`,`title`,`sub`,`category`,`identifier` FROM `reports` WHERE `ID` = @id LIMIT 1',
            { ['@id'] = tonumber(reportId) or 0 })
        row = row and row[1]
        if not row then
            return cb({ r = false, msg = _L("Report not found (it was deleted).") })
        end
        local ownerName = row.identifier
        local u = MySQL.Sync.fetchAll('SELECT `name` FROM `unique_reports_players` WHERE `identifier` = @i LIMIT 1', { ['@i'] = row.identifier })
        if u and u[1] and u[1].name then ownerName = u[1].name end
        rep = {
            owner    = { identifier = row.identifier, name = ownerName },
            category = row.category or row.title,
            Detail   = row.sub,
        }
    end
    local adminIdent, adminName = getIdentifier(source), getName(source)

    MySQL.Async.insert(
        [[INSERT INTO `tickets` (`title`,`category`,`priority`,`status`,`creator_identifier`,`creator_name`,`source_report_id`,`created_at`,`updated_at`)
          VALUES (@title,'report',2,'open',@ident,@name,@rid,@t,@t)]],
        {
            ['@title'] = (_L("Report: %s")):format(rep.category or _L("Untitled")),
            ['@ident'] = rep.owner and rep.owner.identifier or nil,
            ['@name']  = rep.owner and rep.owner.name or _L("Unknown"),
            ['@rid']   = reportId,
            ['@t']     = now(),
        },
        function(insertId)
    local id = tonumber(insertId) or 0
    if id == 0 then return cb({ r = false, msg = _L("Database error.") }) end

    if rep.owner and rep.owner.identifier then
        MySQL.Async.execute(
            'INSERT IGNORE INTO `ticket_participants` (`ticket_id`,`identifier`,`name`,`role`,`added_by`,`added_at`) VALUES (@t,@i,@n,\'creator\',@a,@c)',
            { ['@t'] = id, ['@i'] = rep.owner.identifier, ['@n'] = rep.owner.name, ['@a'] = adminName, ['@c'] = now() })
    end
    MySQL.Async.execute(
        'INSERT IGNORE INTO `ticket_admins` (`ticket_id`,`identifier`,`name`,`assigned_by`,`assigned_at`) VALUES (@t,@i,@n,@n,@c)',
        { ['@t'] = id, ['@i'] = adminIdent, ['@n'] = adminName, ['@c'] = now() })
    MySQL.Async.execute(
        'INSERT INTO `ticket_messages` (`ticket_id`,`identifier`,`name`,`is_admin`,`message`,`created_at`) VALUES (@t,@i,@n,0,@m,@c)',
        { ['@t'] = id, ['@i'] = rep.owner and rep.owner.identifier or nil, ['@n'] = rep.owner and rep.owner.name or _L("Unknown"), ['@m'] = rep.Detail or _L("(no description)"), ['@c'] = now() })
    logSystemMessage(id, (_L("%s created this ticket from report #%s.")):format(adminName, tostring(reportId)))

    cb({ r = true, id = id })
        end)
end)

RegisterServerCallbackSafe('Unique_Ticket:getMine', function(source, cb)
    local identifier = getIdentifier(source)
    if not identifier then return cb({ r = false, data = {} }) end
    local rows = MySQL.Sync.fetchAll(
        [[SELECT DISTINCT t.* FROM `tickets` t
          LEFT JOIN `ticket_participants` p ON p.ticket_id = t.id
          WHERE t.creator_identifier = @i OR p.identifier = @i
          ORDER BY t.updated_at DESC LIMIT 100]],
        { ['@i'] = identifier })
    local out = {}
    for _, r in ipairs(rows or {}) do out[#out + 1] = ticketSummaryRow(r) end
    cb({ r = true, data = out })
end)

RegisterServerCallbackSafe('Unique_Ticket:getAll', function(source, cb, filter)
    if not isTicketAdmin(source) then return cb({ r = false, data = {} }) end
    filter = filter or {}
    local where, params = '1=1', {}
    if filter.status and filter.status ~= 'all' then
        where = where .. ' AND `status` = @status'
        params['@status'] = filter.status
    end
    if filter.mine then
        where = where .. ' AND `id` IN (SELECT `ticket_id` FROM `ticket_admins` WHERE `identifier` = @me)'
        params['@me'] = getIdentifier(source)
    end
    local rows = MySQL.Sync.fetchAll(
        'SELECT * FROM `tickets` WHERE ' .. where .. ' ORDER BY (`status` != \'closed\') DESC, `priority` DESC, `updated_at` DESC LIMIT 300',
        params)
    local out = {}
    for _, r in ipairs(rows or {}) do out[#out + 1] = ticketSummaryRow(r) end
    cb({ r = true, data = out })
end)

RegisterServerCallbackSafe('Unique_Ticket:listOpenReports', function(source, cb)
    if not isTicketAdmin(source) then return cb({ r = false, data = {} }) end
    local ok, reports = pcall(function() return exports[UQ.RES]:GetReports() end)
    local out = {}
    if ok and reports then
        for id, r in pairs(reports) do
            out[#out + 1] = { id = id, category = r.category, detail = r.Detail, owner = r.owner and r.owner.name or '?', status = r.status }
        end
    end
    cb({ r = true, data = out })
end)

local function canView(source, t)
    if isTicketAdmin(source) then return true end
    local identifier = getIdentifier(source)
    if identifier == t.creator_identifier then return true end
    local rows = MySQL.Sync.fetchAll('SELECT 1 FROM `ticket_participants` WHERE `ticket_id` = @t AND `identifier` = @i',
        { ['@t'] = t.id, ['@i'] = identifier })
    return rows and #rows > 0
end

RegisterServerCallbackSafe('Unique_Ticket:getDetail', function(source, cb, ticketId)
    local t = fetchTicket(ticketId)
    if not t or not canView(source, t) then return cb({ r = false }) end
    cb({
        r = true,
        ticket       = ticketSummaryRow(t),
        participants = fetchParticipants(ticketId),
        admins       = fetchAssignedAdmins(ticketId),
        messages     = fetchMessages(ticketId),
    })
end)

RegisterServerCallbackSafe('Unique_Ticket:sendMessage', function(source, cb, ticketId, text)
    local t = fetchTicket(ticketId)
    if not t or not canView(source, t) then return cb({ r = false }) end
    local msg = clean(text, Ticket_Config.MessageMax)
    if not msg then return cb({ r = false, msg = _L("The message is empty.") }) end
    local isAdmin = isTicketAdmin(source)
    local identifier, name = getIdentifier(source), getName(source)

    MySQL.Async.execute(
        'INSERT INTO `ticket_messages` (`ticket_id`,`identifier`,`name`,`is_admin`,`message`,`created_at`) VALUES (@t,@i,@n,@a,@m,@c)',
        { ['@t'] = ticketId, ['@i'] = identifier, ['@n'] = name, ['@a'] = isAdmin and 1 or 0, ['@m'] = msg, ['@c'] = now() })
    MySQL.Async.execute('UPDATE `tickets` SET `updated_at` = @c WHERE `id` = @t', { ['@t'] = ticketId, ['@c'] = now() })

    if not isAdmin then
        notifyAllAdmins('warn', (_L("New message in ticket #%d")):format(ticketId), { name .. ': ' .. msg })
    end
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

RegisterServerCallbackSafe('Unique_Ticket:setPriority', function(source, cb, ticketId, priority)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    priority = tonumber(priority)
    local valid = false
    for _, p in ipairs(Ticket_Config.Priorities) do if p.id == priority then valid = true break end end
    if not valid then return cb({ r = false }) end
    MySQL.Async.execute('UPDATE `tickets` SET `priority` = @p, `updated_at` = @c WHERE `id` = @t',
        { ['@p'] = priority, ['@t'] = ticketId, ['@c'] = now() })
    logSystemMessage(ticketId, (_L("%s changed the ticket priority.")):format(getName(source)))
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

RegisterServerCallbackSafe('Unique_Ticket:getReportTicketIds', function(source, cb, reportId)
    if not isTicketAdmin(source) then return cb({ r = false, data = {} }) end
    local rows = MySQL.Sync.fetchAll(
        'SELECT `id`,`status` FROM `tickets` WHERE `source_report_id` = @r ORDER BY `id` DESC',
        { ['@r'] = reportId })
    cb({ r = true, data = rows or {} })
end)

RegisterServerCallbackSafe('Unique_Ticket:getLinkedReport', function(source, cb, reportId)
    local rows = MySQL.Sync.fetchAll(
        'SELECT ID, title, sub, category, status, admin_name, created_at, closed_at FROM reports WHERE ID = @id',
        { ['@id'] = reportId })
    local r = rows and rows[1]
    if not r then return cb({ r = false }) end
    cb({ r = true, report = {
        id = r.ID, title = r.title, detail = r.sub, category = r.category,
        status = r.status, adminName = r.admin_name,
        createdAt = tonumber(r.created_at) or 0, closedAt = tonumber(r.closed_at) or 0,
    } })
end)

RegisterServerCallbackSafe('Unique_Ticket:setStatus', function(source, cb, ticketId, status)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    local valid = false
    for _, s in ipairs(Ticket_Config.Statuses) do if s.id == status then valid = true break end end
    if not valid then return cb({ r = false }) end

    local adminName = getName(source)
    if status == 'closed' then
        MySQL.Async.execute('UPDATE `tickets` SET `status` = @s, `updated_at` = @c, `closed_at` = @c, `closed_by` = @a WHERE `id` = @t',
            { ['@s'] = status, ['@t'] = ticketId, ['@c'] = now(), ['@a'] = adminName })
    else
        MySQL.Async.execute('UPDATE `tickets` SET `status` = @s, `updated_at` = @c WHERE `id` = @t',
            { ['@s'] = status, ['@t'] = ticketId, ['@c'] = now() })
    end
    logSystemMessage(ticketId, (_L("%s changed the ticket status to \"%s\".")):format(adminName, status))
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

RegisterServerCallbackSafe('Unique_Ticket:searchPlayer', function(source, cb, query)
    if not isTicketAdmin(source) then return cb({ r = false, data = {} }) end
    query = clean(query, 60)
    local out = {}
    if query then
        local q = query:lower()
        for _, src in ipairs(UQ.Sources()) do
            local n = getName(src)
            if n and n:lower():find(q, 1, true) or tostring(src) == query then
                out[#out + 1] = { identifier = getIdentifier(src), name = n, source = src, online = true }
            end
        end
        if #out < 15 then
            local rows = MySQL.Sync.fetchAll(
                'SELECT `identifier`,`name` FROM `unique_reports_players` WHERE `name` LIKE @q LIMIT 15',
                { ['@q'] = '%' .. query .. '%' })
            for _, r in ipairs(rows or {}) do
                local already = false
                for _, o in ipairs(out) do if o.identifier == r.identifier then already = true break end end
                if not already then
                    out[#out + 1] = { identifier = r.identifier, name = r.name or '', online = false }
                end
            end
        end
    end
    cb({ r = true, data = out })
end)

RegisterServerCallbackSafe('Unique_Ticket:addParticipant', function(source, cb, ticketId, identifier, name)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    if not identifier then return cb({ r = false, msg = _L("Invalid player.") }) end
    MySQL.Async.execute(
        'INSERT IGNORE INTO `ticket_participants` (`ticket_id`,`identifier`,`name`,`role`,`added_by`,`added_at`) VALUES (@t,@i,@n,\'involved\',@a,@c)',
        { ['@t'] = ticketId, ['@i'] = identifier, ['@n'] = name or identifier, ['@a'] = getName(source), ['@c'] = now() })
    logSystemMessage(ticketId, (_L("%s added player %s to the ticket.")):format(getName(source), name or identifier))
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

RegisterServerCallbackSafe('Unique_Ticket:removeParticipant', function(source, cb, ticketId, identifier)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    MySQL.Async.execute('DELETE FROM `ticket_participants` WHERE `ticket_id` = @t AND `identifier` = @i',
        { ['@t'] = ticketId, ['@i'] = identifier })
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

RegisterServerCallbackSafe('Unique_Ticket:getOnlineAdmins', function(source, cb)
    if not isTicketAdmin(source) then return cb({ r = false, data = {} }) end
    local out = {}
    for _, src in ipairs(UQ.Sources()) do
        if isTicketAdmin(src) then
            out[#out + 1] = { identifier = getIdentifier(src), name = getName(src), source = src }
        end
    end
    cb({ r = true, data = out })
end)

RegisterServerCallbackSafe('Unique_Ticket:assignAdmin', function(source, cb, ticketId, identifier, name)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    MySQL.Async.execute(
        'INSERT IGNORE INTO `ticket_admins` (`ticket_id`,`identifier`,`name`,`assigned_by`,`assigned_at`) VALUES (@t,@i,@n,@a,@c)',
        { ['@t'] = ticketId, ['@i'] = identifier, ['@n'] = name, ['@a'] = getName(source), ['@c'] = now() })

    MySQL.Async.execute(
        "UPDATE `tickets` SET `status` = 'in_progress', `updated_at` = @c WHERE `id` = @t AND `status` = 'open'",
        { ['@t'] = ticketId, ['@c'] = now() })
    logSystemMessage(ticketId, (_L("%s added %s to the ticket.")):format(getName(source), name))
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

RegisterServerCallbackSafe('Unique_Ticket:unassignAdmin', function(source, cb, ticketId, identifier)
    if not isTicketAdmin(source) then return cb({ r = false }) end
    MySQL.Async.execute('DELETE FROM `ticket_admins` WHERE `ticket_id` = @t AND `identifier` = @i',
        { ['@t'] = ticketId, ['@i'] = identifier })
    broadcastTicketUpdate(ticketId)
    cb({ r = true })
end)

dprint('^2[Unique Reports]^0 Ticket system loaded (server/ticket_main.lua).')

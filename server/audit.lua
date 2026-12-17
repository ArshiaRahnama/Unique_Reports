-- Unique Reports - activity log (audit trail).
-- Every important report event is written to `unique_reports_audit` and can be
-- browsed in the admin panel under "Activity" (Config_Shared.Audit).

local function cfg() return Config_Shared.Audit or {} end

local function clip(v, n)
    if v == nil then return nil end
    v = tostring(v)
    if #v > n then v = v:sub(1, n) end
    return v
end

--- Record one event. Never errors: logging must not break a report flow.
---@param kind string  create|accept|close|archive|delete|rate|ban|action|autoclose
---@param actor string|nil
---@param reportId number|nil
---@param detail string|nil
---@param target string|nil
function Rep.Audit(kind, actor, reportId, detail, target)
    pcall(function()
        if Rep.LogExtra then Rep.LogExtra(kind, actor, reportId, detail, target) end
    end)

    local A = cfg()
    if not A.enabled then return end
    pcall(function()
        MySQL.Async.insert(
            'INSERT INTO `unique_reports_audit` (`at`,`kind`,`report_id`,`actor`,`target`,`detail`) VALUES (@at,@k,@r,@a,@t,@d)',
            {
                ['@at'] = os.time(),
                ['@k']  = clip(kind, 24),
                ['@r']  = tonumber(reportId),
                ['@a']  = clip(actor, 128),
                ['@t']  = clip(target, 128),
                ['@d']  = clip(detail, 255),
            })
    end)
end

local function prune()
    local A = cfg()
    local days = tonumber(A.keepDays) or 0
    if not A.enabled or days <= 0 then return end
    MySQL.Async.execute('DELETE FROM `unique_reports_audit` WHERE `at` < @cut',
        { ['@cut'] = os.time() - days * 86400 })
end

CreateThread(function()
    while not Rep.Ready() do Wait(1000) end
    Wait(15000)
    while true do
        pcall(prune)
        Wait(6 * 60 * 60 * 1000)
    end
end)

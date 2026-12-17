RegisterServerCallbackSafe('Unique_Report:getSatisfaction', function(source, cb)
    if not IsOnDutyAdmin(source) then return cb({}) end
    MySQL.Async.fetchAll(
        "SELECT `admin_name`, AVG(`rating`) AS avg_rating, COUNT(*) AS cnt FROM `admin_report_ratings` GROUP BY `admin_name` ORDER BY avg_rating DESC",
        {}, function(rows) cb(rows or {}) end)
end)

local RES = GetCurrentResourceName()

local REQUIRED_COLUMNS = {
    { 'reports', 'category',           "VARCHAR(32)  DEFAULT 'other'" },
    { 'reports', 'priority',           "TINYINT(2)   DEFAULT 1" },
    { 'reports', 'admin_name',         "VARCHAR(128) DEFAULT NULL" },
    { 'reports', 'meta',               "TEXT         DEFAULT NULL" },
    { 'reports', 'rating',             "TINYINT(2)   DEFAULT 0" },
    { 'reports', 'sla_warned',         "TINYINT(1)   DEFAULT 0" },
    { 'reports', 'accepted_at',        "INT(11)      DEFAULT 0" },
    { 'reports', 'closed_at',          "INT(11)      DEFAULT 0" },
    { 'reports', 'target_identifier',  "VARCHAR(64)  DEFAULT NULL" },
    { 'reports', 'target_name',        "VARCHAR(128) DEFAULT NULL" },
    { 'reports', 'admin_note',         "TEXT         DEFAULT NULL" },
}

local REQUIRED_INDEXES = {
    { 'reports', 'idx_target_created', '(`target_identifier`, `created_at`)' },
    { 'reports', 'idx_status',         '(`status`)' },
    { 'reports', 'idx_identifier',     '(`identifier`)' },
    { 'reports', 'idx_admin',          '(`admin`)' },
    { 'reports', 'idx_created',        '(`created_at`)' },
}

local CREATE_TABLES = {
    [[
    CREATE TABLE IF NOT EXISTS `unique_reports_players` (
      `identifier` VARCHAR(64)  NOT NULL,
      `name`       VARCHAR(128) DEFAULT NULL,
      `level`      INT(11)      NOT NULL DEFAULT 0,
      `xp`         INT(11)      NOT NULL DEFAULT 0,
      `last_seen`  INT(11)      NOT NULL DEFAULT 0,
      PRIMARY KEY (`identifier`),
      KEY `idx_name` (`name`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    ]],
    [[
    CREATE TABLE IF NOT EXISTS `admin_report_ratings` (
      `id`         INT(11)      NOT NULL AUTO_INCREMENT,
      `report_id`  VARCHAR(32)  DEFAULT NULL,
      `admin_name` VARCHAR(128) DEFAULT NULL,
      `rating`     TINYINT(2)   DEFAULT NULL,
      `created_at` DATETIME     DEFAULT NULL,
      PRIMARY KEY (`id`),
      KEY `idx_admin` (`admin_name`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    ]],
    [[
    CREATE TABLE IF NOT EXISTS `admin_report_response_times` (
      `id`               INT(11)      NOT NULL AUTO_INCREMENT,
      `admin_name`       VARCHAR(128) DEFAULT NULL,
      `response_seconds` INT(11)      DEFAULT NULL,
      `created_at`       DATETIME     DEFAULT NULL,
      PRIMARY KEY (`id`),
      KEY `idx_admin` (`admin_name`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    ]],
    [[
    CREATE TABLE IF NOT EXISTS `admin_xp_log` (
      `id`         INT(11)      NOT NULL AUTO_INCREMENT,
      `identifier` VARCHAR(64)  DEFAULT NULL,
      `amount`     INT(11)      DEFAULT 0,
      `reason`     VARCHAR(64)  DEFAULT NULL,
      `created_at` INT(11)      DEFAULT 0,
      PRIMARY KEY (`id`),
      KEY `idx_identifier_created` (`identifier`, `created_at`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    ]],
    [[
    CREATE TABLE IF NOT EXISTS `unique_reports_audit` (
      `id`          INT(11)      NOT NULL AUTO_INCREMENT,
      `at`          INT(11)      NOT NULL DEFAULT 0,
      `kind`        VARCHAR(24)  NOT NULL,
      `report_id`   INT(11)      DEFAULT NULL,
      `actor`       VARCHAR(128) DEFAULT NULL,
      `target`      VARCHAR(128) DEFAULT NULL,
      `detail`      VARCHAR(255) DEFAULT NULL,
      PRIMARY KEY (`id`),
      KEY `idx_at` (`at`),
      KEY `idx_kind_at` (`kind`, `at`),
      KEY `idx_report` (`report_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    ]],
    [[
    CREATE TABLE IF NOT EXISTS `admin_streak_state` (
      `identifier`        VARCHAR(64) NOT NULL,
      `current_streak`    INT(11)     DEFAULT 0,
      `last_bonus_streak` INT(11)     DEFAULT 0,
      `updated_at`        INT(11)     DEFAULT 0,
      PRIMARY KEY (`identifier`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    ]],
}

SchemaGuard = { ready = false, log = {} }

local function columnExists(table_, column)
    local rows = MySQL.Sync.fetchAll([[
        SELECT COUNT(*) AS n FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND COLUMN_NAME = @c
    ]], { ['@t'] = table_, ['@c'] = column })
    return rows and rows[1] and tonumber(rows[1].n) > 0
end

local function indexExists(table_, indexName)
    local rows = MySQL.Sync.fetchAll([[
        SELECT COUNT(*) AS n FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i
    ]], { ['@t'] = table_, ['@i'] = indexName })
    return rows and rows[1] and tonumber(rows[1].n) > 0
end

local function tableExists(table_)
    local rows = MySQL.Sync.fetchAll([[
        SELECT COUNT(*) AS n FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t
    ]], { ['@t'] = table_ })
    return rows and rows[1] and tonumber(rows[1].n) > 0
end

local function runMigration()
    if not tableExists('reports') then

        dprint((_L("^1[%s]^0 The `reports` table does not exist. Import sql/reports.sql, then restart the resource.")):format(RES))
        return
    end

    local addedCols, addedIdx, addedTables = 0, 0, 0

    for _, def in ipairs(REQUIRED_COLUMNS) do
        local table_, column, definition = def[1], def[2], def[3]
        local ok, exists = pcall(columnExists, table_, column)
        if ok and not exists then
            local alterOk, err = pcall(function()
                MySQL.Sync.execute(("ALTER TABLE `%s` ADD COLUMN `%s` %s"):format(table_, column, definition), {})
            end)
            if alterOk then
                addedCols = addedCols + 1
                dprint((_L("^3[%s]^0 New column added: %s.%s")):format(RES, table_, column))
            else
                dprint((_L("^1[%s]^0 Could not add column %s.%s: %s")):format(RES, table_, column, tostring(err)))
            end
        elseif not ok then
            dprint((_L("^1[%s]^0 Column check failed for %s.%s: %s")):format(RES, table_, column, tostring(exists)))
        end
    end

    for _, def in ipairs(REQUIRED_INDEXES) do
        local table_, indexName, cols = def[1], def[2], def[3]
        local ok, exists = pcall(indexExists, table_, indexName)
        if ok and not exists then
            local alterOk, err = pcall(function()
                MySQL.Sync.execute(("ALTER TABLE `%s` ADD INDEX `%s` %s"):format(table_, indexName, cols), {})
            end)
            if alterOk then
                addedIdx = addedIdx + 1
            end

        end
    end

    for _, createSql in ipairs(CREATE_TABLES) do
        local ok, err = pcall(function() MySQL.Sync.execute(createSql, {}) end)
        if not ok then
            dprint((_L("^1[%s]^0 Creating one of the stats tables failed: %s")):format(RES, tostring(err)))
        else
            addedTables = addedTables + 1
        end
    end

    if addedCols > 0 or addedIdx > 0 then
        dprint((_L("^2[%s]^0 Database schema updated automatically: %d new column(s), %d new index(es).")):format(RES, addedCols, addedIdx))
    end

    SchemaGuard.ready = true
end

MySQL.ready(function()
    local ok, err = pcall(runMigration)
    if not ok then
        dprint((_L("^1[%s]^0 SchemaGuard failed: %s")):format(RES, tostring(err)))
        dprint((_L("^1[%s]^0 To fix manually: run sql/reports.sql directly on the database.")):format(RES))
    end
end)

RegisterCommand('reportschema', function(source)
    if source ~= 0 then return end
    dprint(('[%s] SchemaGuard ready: %s'):format(RES, tostring(SchemaGuard.ready)))
    for _, def in ipairs(REQUIRED_COLUMNS) do
        local exists = columnExists(def[1], def[2])
        dprint(('   %s %s.%s'):format(exists and '✓' or '✗', def[1], def[2]))
    end
end, true)

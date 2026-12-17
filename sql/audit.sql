-- Optional: the resource creates this table automatically on start.
CREATE TABLE IF NOT EXISTS `unique_reports_audit` (
  `id`        INT(11)      NOT NULL AUTO_INCREMENT,
  `at`        INT(11)      NOT NULL DEFAULT 0,
  `kind`      VARCHAR(24)  NOT NULL,
  `report_id` INT(11)      DEFAULT NULL,
  `actor`     VARCHAR(128) DEFAULT NULL,
  `target`    VARCHAR(128) DEFAULT NULL,
  `detail`    VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_at` (`at`),
  KEY `idx_kind_at` (`kind`, `at`),
  KEY `idx_report` (`report_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

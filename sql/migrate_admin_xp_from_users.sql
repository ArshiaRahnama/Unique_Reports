INSERT INTO `unique_reports_players` (`identifier`, `name`, `xp`, `last_seen`)
SELECT `identifier`, `playerName`, `unique_admin_xp`, UNIX_TIMESTAMP()
FROM `users`
WHERE `unique_admin_xp` > 0
ON DUPLICATE KEY UPDATE `xp` = VALUES(`xp`);

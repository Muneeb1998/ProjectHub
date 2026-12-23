-- Dedicated development database used only by Prisma Migrate.
CREATE DATABASE IF NOT EXISTS `projecthub_shadow`;
GRANT ALL PRIVILEGES ON `projecthub_shadow`.* TO 'node_user'@'%';

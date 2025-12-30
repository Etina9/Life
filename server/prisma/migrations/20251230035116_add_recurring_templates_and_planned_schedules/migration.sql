-- AlterTable
ALTER TABLE `time_logs` ADD COLUMN `planned_schedule_id` INTEGER NULL,
    ADD COLUMN `tags` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `todos` ADD COLUMN `estimated_duration` INTEGER NULL,
    ADD COLUMN `is_scheduled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `scheduled_for` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `recurring_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `duration` INTEGER NOT NULL,
    `tags` VARCHAR(191) NULL,
    `color` VARCHAR(191) NULL,
    `icon` VARCHAR(191) NULL,
    `recurrence_rule` TEXT NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `start_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `end_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `recurring_templates_user_id_is_active_idx`(`user_id`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `planned_schedules` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `recurring_template_id` INTEGER NULL,
    `todo_id` INTEGER NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `start_time` DATETIME(3) NOT NULL,
    `end_time` DATETIME(3) NOT NULL,
    `duration` INTEGER NOT NULL,
    `tags` VARCHAR(191) NULL,
    `color` VARCHAR(191) NULL,
    `source` VARCHAR(191) NOT NULL,
    `is_completed` BOOLEAN NOT NULL DEFAULT false,
    `completed_at` DATETIME(3) NULL,
    `variance` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `planned_schedules_user_id_start_time_idx`(`user_id`, `start_time`),
    INDEX `planned_schedules_source_idx`(`source`),
    INDEX `planned_schedules_is_completed_idx`(`is_completed`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `time_logs_planned_schedule_id_idx` ON `time_logs`(`planned_schedule_id`);

-- CreateIndex
CREATE INDEX `todos_is_scheduled_scheduled_for_idx` ON `todos`(`is_scheduled`, `scheduled_for`);

-- AddForeignKey
ALTER TABLE `time_logs` ADD CONSTRAINT `time_logs_planned_schedule_id_fkey` FOREIGN KEY (`planned_schedule_id`) REFERENCES `planned_schedules`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_templates` ADD CONSTRAINT `recurring_templates_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planned_schedules` ADD CONSTRAINT `planned_schedules_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planned_schedules` ADD CONSTRAINT `planned_schedules_recurring_template_id_fkey` FOREIGN KEY (`recurring_template_id`) REFERENCES `recurring_templates`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planned_schedules` ADD CONSTRAINT `planned_schedules_todo_id_fkey` FOREIGN KEY (`todo_id`) REFERENCES `todos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

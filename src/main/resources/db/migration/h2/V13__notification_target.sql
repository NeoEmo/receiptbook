-- Ссылка на объект для deep-link уведомлений.

ALTER TABLE notifications ADD COLUMN target_type VARCHAR(32);
ALTER TABLE notifications ADD COLUMN target_id BIGINT;

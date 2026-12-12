-- Stage 4: блокировка пользователей и аудит авторства.

ALTER TABLE users ADD COLUMN blocked_at TIMESTAMP(6) WITH TIME ZONE;
ALTER TABLE users ADD COLUMN blocked_until TIMESTAMP(6) WITH TIME ZONE;
ALTER TABLE users ADD COLUMN block_reason VARCHAR(500);
ALTER TABLE users ADD COLUMN blocked_by_id BIGINT;

ALTER TABLE users
    ADD CONSTRAINT fk_users_blocked_by FOREIGN KEY (blocked_by_id) REFERENCES users (id) ON DELETE SET NULL;

CREATE INDEX idx_users_blocked_until ON users (blocked_until);

ALTER TABLE books ADD COLUMN created_by_id BIGINT;
ALTER TABLE books ADD COLUMN updated_by_id BIGINT;

ALTER TABLE books
    ADD CONSTRAINT fk_books_created_by FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE books
    ADD CONSTRAINT fk_books_updated_by FOREIGN KEY (updated_by_id) REFERENCES users (id) ON DELETE SET NULL;

CREATE INDEX idx_books_created_by ON books (created_by_id);
CREATE INDEX idx_books_updated_by ON books (updated_by_id);

ALTER TABLE recipes ADD COLUMN created_by_id BIGINT;
ALTER TABLE recipes ADD COLUMN updated_by_id BIGINT;

ALTER TABLE recipes
    ADD CONSTRAINT fk_recipes_created_by FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE recipes
    ADD CONSTRAINT fk_recipes_updated_by FOREIGN KEY (updated_by_id) REFERENCES users (id) ON DELETE SET NULL;

CREATE INDEX idx_recipes_created_by ON recipes (created_by_id);
CREATE INDEX idx_recipes_updated_by ON recipes (updated_by_id);

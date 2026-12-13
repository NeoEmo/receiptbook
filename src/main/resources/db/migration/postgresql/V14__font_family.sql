-- Шрифт оформления книги и рецепта.

ALTER TABLE books ADD COLUMN font_family VARCHAR(16) NOT NULL DEFAULT 'DEFAULT';
ALTER TABLE recipes ADD COLUMN font_family VARCHAR(16) NOT NULL DEFAULT 'DEFAULT';

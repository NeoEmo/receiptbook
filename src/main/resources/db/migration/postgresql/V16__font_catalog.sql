-- Каталог шрифтов: строковые идентификаторы вместо enum DEFAULT/SERIF/MONO.

UPDATE books SET font_family = 'LITERATA' WHERE font_family = 'SERIF';
UPDATE books SET font_family = 'JETBRAINS_MONO' WHERE font_family = 'MONO';
UPDATE recipes SET font_family = 'LITERATA' WHERE font_family = 'SERIF';
UPDATE recipes SET font_family = 'JETBRAINS_MONO' WHERE font_family = 'MONO';

ALTER TABLE books ALTER COLUMN font_family SET DATA TYPE VARCHAR(32);
ALTER TABLE recipes ALTER COLUMN font_family SET DATA TYPE VARCHAR(32);

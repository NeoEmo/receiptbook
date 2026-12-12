package hexletstd.mypet.receiptbook.service;

import java.nio.file.Path;

/**
 * Найденный файл изображения.
 *
 * @param path путь к файлу
 * @param contentType MIME-тип
 */
public record StoredFile(Path path, String contentType) {}

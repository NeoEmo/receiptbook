package hexletstd.mypet.receiptbook.service;

/**
 * Сохранённое изображение.
 *
 * @param url публичный URL файла
 * @param sizeBytes размер файла в байтах
 */
public record StoredImage(String url, long sizeBytes) {}

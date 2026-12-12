package hexletstd.mypet.receiptbook.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Настройки локального хранилища загруженных файлов.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.storage")
public class StorageProperties {
	/**
	 * Каталог для загруженных файлов.
	 */
	private String uploadDir;
	/**
	 * Максимальный размер файла в байтах.
	 */
	private long maxSizeBytes = 5 * 1024 * 1024;
	/**
	 * Максимальная сторона изображения в пикселях.
	 */
	private int maxDimension = 4096;
}

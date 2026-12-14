package hexletstd.mypet.receiptbook.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Настройки временных рецептов (черновиков) и их скриншотов.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.drafts")
public class DraftProperties {
	/**
	 * Срок жизни черновика в днях. После него черновик удаляется вместе со скриншотами.
	 */
	private int ttlDays = 31;
	/**
	 * За сколько дней до удаления начинают приходить ежедневные уведомления.
	 */
	private int notifyDaysBefore = 7;
	/**
	 * Максимальное количество скриншотов в одном черновике.
	 */
	private int maxScreenshots = 10;
	/**
	 * Максимальное количество активных черновиков у пользователя.
	 */
	private int maxDrafts = 20;
	/**
	 * Максимальный размер одного скриншота в байтах.
	 */
	private long maxFileBytes = 7L * 1024 * 1024;
	/**
	 * Максимальная сторона скриншота в пикселях.
	 */
	private int maxFileDimension = 8192;
	/**
	 * Суммарный размер скриншотов пользователя по всем черновикам, в байтах.
	 */
	private long maxTotalBytes = 100L * 1024 * 1024;
}

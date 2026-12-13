package hexletstd.mypet.receiptbook.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Настройки доставки писем: основной SMTP и локальная копия в Mailpit.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.mail")
public class AppMailProperties {
	/**
	 * Дублировать письма в Mailpit.
	 */
	private boolean duplicateToMailpit = true;
	/**
	 * Разрешать отправку только в Mailpit, если основной SMTP недоступен.
	 */
	private boolean fallbackToMailpit = true;
	/**
	 * Настройки Mailpit.
	 */
	private Mailpit mailpit = new Mailpit();

	/**
	 * Параметры локального SMTP Mailpit.
	 */
	@Getter
	@Setter
	public static class Mailpit {
		/**
		 * Включён ли Mailpit.
		 */
		private boolean enabled;
		/**
		 * Хост Mailpit.
		 */
		private String host = "localhost";
		/**
		 * Порт SMTP Mailpit.
		 */
		private int port = 1025;
		/**
		 * Публичный URL веб-интерфейса Mailpit.
		 */
		private String publicUrl = "http://localhost:8025";
	}
}

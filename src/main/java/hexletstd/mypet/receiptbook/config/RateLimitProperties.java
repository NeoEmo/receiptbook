package hexletstd.mypet.receiptbook.config;

import java.time.Duration;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Настройки ограничения частоты запросов.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.rate-limit")
public class RateLimitProperties {
	/**
	 * Включает rate limiting.
	 */
	private boolean enabled = true;
	/**
	 * Доверять заголовку {@code X-Forwarded-For}.
	 */
	private boolean trustForwardedHeaders;
	/**
	 * Лимит попыток логина с одного IP.
	 */
	private int loginIpLimit = 10;
	/**
	 * Лимит неудачных попыток логина на email.
	 */
	private int loginEmailLimit = 5;
	/**
	 * Окно лимитов логина.
	 */
	private Duration loginWindow = Duration.ofMinutes(15);
	/**
	 * Лимит регистраций с одного IP.
	 */
	private int registerIpLimit = 5;
	/**
	 * Окно лимита регистраций.
	 */
	private Duration registerWindow = Duration.ofHours(1);
	/**
	 * Лимит повторных писем на email.
	 */
	private int resendEmailLimit = 3;
	/**
	 * Лимит повторных писем с одного IP.
	 */
	private int resendIpLimit = 10;
	/**
	 * Окно лимитов повторной отправки.
	 */
	private Duration resendWindow = Duration.ofMinutes(15);
}

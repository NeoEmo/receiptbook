package hexletstd.mypet.receiptbook;

import hexletstd.mypet.receiptbook.config.AppMailProperties;
import hexletstd.mypet.receiptbook.config.AuthProperties;
import hexletstd.mypet.receiptbook.config.DraftProperties;
import hexletstd.mypet.receiptbook.config.FontProperties;
import hexletstd.mypet.receiptbook.config.RateLimitProperties;
import hexletstd.mypet.receiptbook.config.StorageProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.mail.autoconfigure.MailSenderAutoConfiguration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Точка входа ReceiptBook.
 * <p>
 * Профиль по умолчанию задаётся в {@code application.yaml} и может быть
 * переопределён через {@code --spring.profiles.active} или переменную окружения.
 */
@SpringBootApplication(exclude = MailSenderAutoConfiguration.class)
@EnableJpaAuditing(auditorAwareRef = "auditorAware")
@EnableScheduling
@EnableConfigurationProperties({
		AuthProperties.class,
		StorageProperties.class,
		DraftProperties.class,
		FontProperties.class,
		RateLimitProperties.class,
		AppMailProperties.class,
})
public class ReceiptBookApplication {
	public static void main(String[] args) {
		SpringApplication.run(ReceiptBookApplication.class, args);
	}
}

package hexletstd.mypet.receiptbook;

import hexletstd.mypet.receiptbook.config.AuthProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Точка входа ReceiptBook.
 * <p>
 * Профиль по умолчанию задаётся в {@code application.yaml} и может быть
 * переопределён через {@code --spring.profiles.active} или переменную окружения.
 */
@SpringBootApplication
@EnableJpaAuditing(auditorAwareRef = "auditorAware")
@EnableScheduling
@EnableConfigurationProperties(AuthProperties.class)
public class ReceiptBookApplication {
	public static void main(String[] args) {
		SpringApplication.run(ReceiptBookApplication.class, args);
	}
}

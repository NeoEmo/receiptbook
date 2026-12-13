package hexletstd.mypet.receiptbook.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

/**
 * Отдельный SMTP-отправитель для Mailpit.
 */
@Configuration
public class MailpitMailConfig {
	/**
	 * Создаёт отправителя для Mailpit, если он включён.
	 *
	 * @param properties настройки Mailpit
	 * @return JavaMailSender для Mailpit
	 */
	@Bean
	@ConditionalOnProperty(prefix = "app.mail.mailpit", name = "enabled", havingValue = "true")
	public JavaMailSender mailpitJavaMailSender(AppMailProperties properties) {
		JavaMailSenderImpl sender = new JavaMailSenderImpl();
		sender.setHost(properties.getMailpit().getHost());
		sender.setPort(properties.getMailpit().getPort());
		sender.setDefaultEncoding("UTF-8");
		return sender;
	}
}

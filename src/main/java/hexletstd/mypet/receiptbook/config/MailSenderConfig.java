package hexletstd.mypet.receiptbook.config;

import java.util.Properties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

/**
 * Основной SMTP-отправитель из {@code spring.mail.*}.
 */
@Configuration
public class MailSenderConfig {
	/**
	 * Создаёт основной JavaMailSender.
	 *
	 * @param host SMTP-хост
	 * @param port SMTP-порт
	 * @param username имя пользователя
	 * @param password пароль
	 * @param auth включать ли auth
	 * @param starttls включать ли STARTTLS
	 * @param ssl включать ли SSL
	 * @return основной отправитель
	 */
	@Bean(name = "primaryJavaMailSender")
	@Primary
	public JavaMailSender primaryJavaMailSender(
			@Value("${spring.mail.host:localhost}") String host,
			@Value("${spring.mail.port:1025}") int port,
			@Value("${spring.mail.username:}") String username,
			@Value("${spring.mail.password:}") String password,
			@Value("${spring.mail.properties.mail.smtp.auth:false}") boolean auth,
			@Value("${spring.mail.properties.mail.smtp.starttls.enable:false}") boolean starttls,
			@Value("${spring.mail.properties.mail.smtp.ssl.enable:false}") boolean ssl
	) {
		JavaMailSenderImpl sender = new JavaMailSenderImpl();
		sender.setHost(host);
		sender.setPort(port);
		if (username != null && !username.isBlank()) {
			sender.setUsername(username);
			sender.setPassword(password);
		}
		Properties properties = sender.getJavaMailProperties();
		properties.put("mail.smtp.auth", Boolean.toString(auth));
		properties.put("mail.smtp.starttls.enable", Boolean.toString(starttls));
		properties.put("mail.smtp.ssl.enable", Boolean.toString(ssl));
		sender.setDefaultEncoding("UTF-8");
		return sender;
	}
}

package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.AppMailProperties;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Отправляет письмо через основной SMTP и дублирует его в Mailpit.
 */
@Service
@Slf4j
public class MailDeliveryService {
	private final JavaMailSender primarySender;
	private final JavaMailSender mailpitSender;
	private final AppMailProperties properties;
	private final String primaryHost;
	private final int primaryPort;

	public MailDeliveryService(
			JavaMailSender primarySender,
			@Qualifier("mailpitJavaMailSender") Optional<JavaMailSender> mailpitSender,
			AppMailProperties properties,
			@Value("${spring.mail.host:localhost}") String primaryHost,
			@Value("${spring.mail.port:1025}") int primaryPort
	) {
		this.primarySender = primarySender;
		this.mailpitSender = mailpitSender.orElse(null);
		this.properties = properties;
		this.primaryHost = primaryHost;
		this.primaryPort = primaryPort;
	}

	/**
	 * Отправляет письмо.
	 *
	 * @param message письмо
	 */
	public void send(SimpleMailMessage message) {
		boolean primaryIsMailpit = isMailpit(primaryHost, primaryPort);
		try {
			primarySender.send(message);
		} catch (MailException e) {
			if (!primaryIsMailpit && mailpitAvailable() && properties.isFallbackToMailpit()) {
				try {
					mailpitSender.send(message);
					log.warn("Primary SMTP failed, message was delivered to Mailpit only: {}", e.getMessage());
					return;
				} catch (MailException mailpitError) {
					e.addSuppressed(mailpitError);
				}
			}
			throw e;
		}

		if (!primaryIsMailpit && mailpitAvailable() && properties.isDuplicateToMailpit()) {
			try {
				mailpitSender.send(message);
			} catch (MailException e) {
				log.warn("Primary SMTP delivered the message, but Mailpit copy failed: {}", e.getMessage());
			}
		}
	}

	private boolean mailpitAvailable() {
		return mailpitSender != null && properties.getMailpit().isEnabled();
	}

	private boolean isMailpit(String host, int port) {
		return properties.getMailpit().isEnabled()
				&& host != null
				&& host.equalsIgnoreCase(properties.getMailpit().getHost())
				&& port == properties.getMailpit().getPort();
	}
}

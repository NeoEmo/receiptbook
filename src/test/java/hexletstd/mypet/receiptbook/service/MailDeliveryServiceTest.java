package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.AppMailProperties;
import java.util.Optional;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

/**
 * Проверяет отправку в основной SMTP и дублирование в Mailpit.
 */
class MailDeliveryServiceTest {
	private final JavaMailSender primary = Mockito.mock(JavaMailSender.class);
	private final JavaMailSender mailpit = Mockito.mock(JavaMailSender.class);
	private final SimpleMailMessage message = new SimpleMailMessage();

	@Test
	void duplicatesMessageToMailpit() {
		AppMailProperties properties = properties(true, true, "mailpit", 1025);
		MailDeliveryService service =
				new MailDeliveryService(primary, Optional.of(mailpit), properties, "smtp.example.com", 587);

		service.send(message);

		Mockito.verify(primary).send(message);
		Mockito.verify(mailpit).send(message);
	}

	@Test
	void doesNotDuplicateWhenPrimaryIsMailpit() {
		AppMailProperties properties = properties(true, true, "mailpit", 1025);
		MailDeliveryService service =
				new MailDeliveryService(primary, Optional.of(mailpit), properties, "mailpit", 1025);

		service.send(message);

		Mockito.verify(primary).send(message);
		Mockito.verifyNoInteractions(mailpit);
	}

	@Test
	void fallsBackToMailpitWhenPrimaryFails() {
		AppMailProperties properties = properties(true, true, "mailpit", 1025);
		Mockito.doThrow(new MailSendException("primary down")).when(primary).send(message);
		MailDeliveryService service =
				new MailDeliveryService(primary, Optional.of(mailpit), properties, "smtp.example.com", 587);

		service.send(message);

		Mockito.verify(mailpit).send(message);
	}

	@Test
	void throwsWhenPrimaryFailsAndFallbackDisabled() {
		AppMailProperties properties = properties(true, false, "mailpit", 1025);
		Mockito.doThrow(new MailSendException("primary down")).when(primary).send(message);
		MailDeliveryService service =
				new MailDeliveryService(primary, Optional.of(mailpit), properties, "smtp.example.com", 587);

		Assertions.assertThrows(MailSendException.class, () -> service.send(message));
		Mockito.verifyNoInteractions(mailpit);
	}

	private AppMailProperties properties(boolean duplicate, boolean fallback, String host, int port) {
		AppMailProperties properties = new AppMailProperties();
		properties.setDuplicateToMailpit(duplicate);
		properties.setFallbackToMailpit(fallback);
		properties.getMailpit().setEnabled(true);
		properties.getMailpit().setHost(host);
		properties.getMailpit().setPort(port);
		return properties;
	}
}

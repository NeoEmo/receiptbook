package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.AuthProperties;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.model.EmailVerificationToken;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.repository.EmailVerificationTokenRepository;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Подтверждение email: выдача токена, письмо и проверка.
 */
@Service
public class EmailVerificationService {
	private static final int TOKEN_BYTES = 32;
	private static final SecureRandom RANDOM = new SecureRandom();
	private final EmailVerificationTokenRepository tokenRepository;
	private final UserRepository userRepository;
	private final JavaMailSender mailSender;
	private final AuthProperties authProperties;

	public EmailVerificationService(
			EmailVerificationTokenRepository tokenRepository,
			UserRepository userRepository,
			JavaMailSender mailSender,
			AuthProperties authProperties
	) {
		this.tokenRepository = tokenRepository;
		this.userRepository = userRepository;
		this.mailSender = mailSender;
		this.authProperties = authProperties;
	}

	/**
	 * Создаёт токен и отправляет письмо со ссылкой подтверждения.
	 *
	 * @param user пользователь
	 */
	@Transactional
	public void sendVerification(User user) {
		if (!authProperties.isEmailVerificationEnabled()) {
			return;
		}
		tokenRepository.deleteUnusedByUserId(user.getId());
		String rawToken = generateToken();
		EmailVerificationToken token = new EmailVerificationToken();
		token.setUser(user);
		token.setTokenHash(hash(rawToken));
		token.setExpiresAt(Instant.now().plus(authProperties.getEmailVerificationTtl()));
		tokenRepository.save(token);

		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(authProperties.getMailFrom());
		message.setTo(user.getEmail());
		message.setSubject("Подтверждение email в ReceiptBook");
		message.setText(
				"Подтвердите email: " + authProperties.getAppBaseUrl() + "/verify-email?token=" + rawToken
		);
		mailSender.send(message);
	}

	/**
	 * Подтверждает email по токену.
	 *
	 * @param rawToken токен из письма
	 * @return подтверждённый пользователь
	 */
	@Transactional
	public User verify(String rawToken) {
		EmailVerificationToken token = tokenRepository
			.findByTokenHashForUpdate(hash(rawToken))
		 .orElseThrow(() -> new BadRequestException("Invalid or expired verification token"));
		if (token.getUsedAt() != null || !token.getExpiresAt().isAfter(Instant.now())) {
			throw new BadRequestException("Invalid or expired verification token");
		}
		token.setUsedAt(Instant.now());
		User user = token.getUser();
		user.setEmailVerified(true);
		userRepository.save(user);
		return user;
	}

	/**
	 * Повторно отправляет письмо, если пользователь существует и не подтверждён.
	 *
	 * @param email email пользователя
	 */
	@Transactional
	public void resend(String email) {
		if (!authProperties.isEmailVerificationEnabled()) {
			return;
		}
		userRepository
			.findByEmailIgnoreCase(email)
		 .filter(user -> !user.isEmailVerified())
		 .ifPresent(this::sendVerification);
	}

	private String generateToken() {
		byte[] bytes = new byte[TOKEN_BYTES];
		RANDOM.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private String hash(String rawToken) {
		try {
			byte[] digest = MessageDigest
				.getInstance("SHA-256")
			 .digest(rawToken.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 is not available", e);
		}
	}
}

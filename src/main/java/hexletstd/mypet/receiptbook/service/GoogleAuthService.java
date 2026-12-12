package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.AuthProperties;
import hexletstd.mypet.receiptbook.exceptions.ServiceUnavailableException;
import hexletstd.mypet.receiptbook.exceptions.UnauthorizedException;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.UserIdentity;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.UserIdentityRepository;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Вход через Google: проверка ID token, привязка identity и создание пользователя.
 */
@Service
public class GoogleAuthService {
	private static final String PROVIDER_GOOGLE = "GOOGLE";
	private final JwtDecoder googleJwtDecoder;
	private final AuthProperties authProperties;
	private final UserRepository userRepository;
	private final UserIdentityRepository userIdentityRepository;

	public GoogleAuthService(
			@Qualifier("googleJwtDecoder") JwtDecoder googleJwtDecoder,
			AuthProperties authProperties,
			UserRepository userRepository,
			UserIdentityRepository userIdentityRepository
	) {
		this.googleJwtDecoder = googleJwtDecoder;
		this.authProperties = authProperties;
		this.userRepository = userRepository;
		this.userIdentityRepository = userIdentityRepository;
	}

	/**
	 * Проверяет Google ID token и возвращает пользователя.
	 *
	 * @param idToken ID token от Google Identity Services
	 * @return пользователь ReceiptBook
	 */
	@Transactional
	public User authenticate(String idToken) {
		if (authProperties.getGoogle().getClientId() == null
				|| authProperties.getGoogle().getClientId().isBlank()) {
			throw new ServiceUnavailableException("Google login is not configured");
		}

		Jwt jwt;
		try {
			jwt = googleJwtDecoder.decode(idToken);
		} catch (JwtException e) {
			throw new UnauthorizedException("Invalid Google token");
		}

		String subject = jwt.getSubject();
		String email = jwt.getClaimAsString("email");
		boolean emailVerified = isEmailVerified(jwt.getClaim("email_verified"));
		if (subject == null || subject.isBlank() || email == null || email.isBlank() || !emailVerified) {
			throw new UnauthorizedException("Google email is not verified");
		}

		return userIdentityRepository
			.findByProviderAndSubject(PROVIDER_GOOGLE, subject)
		 .map(UserIdentity::getUser)
		 .orElseGet(() -> linkOrCreateUser(subject, email, jwt.getClaimAsString("name")));
	}

	private User linkOrCreateUser(String subject, String email, String name) {
		String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
		User user = userRepository
			.findByEmailIgnoreCase(normalizedEmail)
		 .orElseGet(() -> createPasswordlessUser(normalizedEmail, name));
		user.setEmailVerified(true);

		UserIdentity identity = new UserIdentity();
		identity.setUser(user);
		identity.setProvider(PROVIDER_GOOGLE);
		identity.setSubject(subject);
		userIdentityRepository.save(identity);
		return user;
	}

	private User createPasswordlessUser(String email, String name) {
		User user = new User();
		user.setEmail(email);
		user.setFullName(name == null || name.isBlank() ? email : name.trim());
		user.setRole(Role.USER);
		return userRepository.save(user);
	}

	private boolean isEmailVerified(Object value) {
		return Boolean.TRUE.equals(value) || "true".equalsIgnoreCase(String.valueOf(value));
	}
}

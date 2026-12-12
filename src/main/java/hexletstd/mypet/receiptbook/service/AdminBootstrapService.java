package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import java.util.Locale;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Создаёт администратора при старте приложения, если он ещё не существует.
 * <p>
 * Используется профильными инициализаторами: в {@code local} — с дефолтными
 * учётными данными, в {@code web} — с обязательными значениями из окружения.
 * Если пользователь с таким email уже существует, роль не меняется.
 */
@Slf4j
@Service
public class AdminBootstrapService {
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;

	public AdminBootstrapService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
	}

	/**
	 * Создаёт администратора, если пользователь с таким email ещё не зарегистрирован.
	 *
	 * @param email email администратора
	 * @param password сырой пароль администратора
	 */
	@Transactional
	public void createIfMissing(String email, String password) {
		String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
		userRepository
			.findByEmailIgnoreCase(normalizedEmail)
		 .ifPresentOrElse(user -> log.warn(
				 "Admin bootstrap skipped: user {} already exists with role {}",
				 normalizedEmail,
				 user.getRole()
		 ), () -> {
			 User admin = new User();
			 admin.setFullName("Administrator");
			 admin.setEmail(normalizedEmail);
			 admin.setPasswordDigest(passwordEncoder.encode(password));
			 admin.setRole(Role.ADMIN);
			 admin.setEmailVerified(true);
			 userRepository.save(admin);
			 log.info("Admin user {} created", normalizedEmail);
		 });
	}
}

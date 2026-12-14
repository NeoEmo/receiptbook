package hexletstd.mypet.receiptbook.config;

import hexletstd.mypet.receiptbook.service.AdminBootstrapService;
import java.util.Locale;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Проверяет обязательные параметры администратора для профилей {@code web}
 * и {@code local-self-hosting} и создаёт администратора, если его ещё нет.
 * <p>
 * Без {@code APP_ADMIN_EMAIL} и {@code APP_ADMIN_PASSWORD} приложение не стартует.
 * Пароль проверяется на минимальную длину и на словарные значения вида
 * {@code change-me-too}, чтобы пример из {@code .env.example} не оказался рабочим
 * паролем на живом стенде.
 */
@Component
@Profile({"web", "local-self-hosting"})
public class WebAdminInitializer implements ApplicationRunner {
	/**
	 * Минимальная длина пароля администратора.
	 */
	static final int MIN_PASSWORD_LENGTH = 12;
	private static final Set<String> WEAK_PASSWORDS = Set.of(
			"admin",
			"admin123",
			"administrator",
			"password",
			"password123",
			"change-me",
			"change-me-too",
			"password123456",
			"qwerty123456",
			"123456789012",
			"receiptbook",
			"receiptbook123"
	);
	private final AdminBootstrapService adminBootstrapService;
	private final String email;
	private final String password;

	public WebAdminInitializer(
			AdminBootstrapService adminBootstrapService,
			@Value("${app.admin.email:}") String email,
			@Value("${app.admin.password:}") String password
	) {
		this.adminBootstrapService = adminBootstrapService;
		this.email = email;
		this.password = password;
	}

	@Override
	public void run(ApplicationArguments args) {
		validateCredentials(email, password);
		adminBootstrapService.createIfMissing(email, password.trim());
	}

	/**
	 * Проверяет учётные данные администратора из окружения.
	 *
	 * @param email email администратора
	 * @param password пароль администратора
	 * @throws IllegalStateException если данные отсутствуют, слишком короткие или словарные
	 */
	static void validateCredentials(String email, String password) {
		if (email == null || email.isBlank() || password == null || password.isBlank()) {
			throw new IllegalStateException(
					"Для профилей web и local-self-hosting обязательны APP_ADMIN_EMAIL и APP_ADMIN_PASSWORD. "
					+ "Пример: APP_ADMIN_EMAIL=admin@example.com "
					+ "APP_ADMIN_PASSWORD=<strong-password>"
			);
		}
		String value = password.trim();
		if (value.length() < MIN_PASSWORD_LENGTH) {
			throw new IllegalStateException(
					"APP_ADMIN_PASSWORD слишком короткий: минимум " + MIN_PASSWORD_LENGTH + " символов"
			);
		}
		if (WEAK_PASSWORDS.contains(value.toLowerCase(Locale.ROOT))) {
			throw new IllegalStateException(
					"APP_ADMIN_PASSWORD слишком простой: придумайте пароль, которого нет в примерах и словарях"
			);
		}
	}
}

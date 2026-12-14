package hexletstd.mypet.receiptbook.config;

import hexletstd.mypet.receiptbook.service.AdminBootstrapService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Проверяет обязательные параметры администратора для профиля {@code web}
 * и создаёт администратора, если он ещё не существует.
 * <p>
 * Если {@code APP_ADMIN_EMAIL} или {@code APP_ADMIN_PASSWORD} не заданы,
 * приложение завершает запуск с понятным сообщением.
 * <p>
 * Профиль {@code local-self-hosting} использует то же поведение: домашний стенд
 * нельзя случайно оставить с дефолтным {@code admin/admin}.
 */
@Component
@Profile({"web", "local-self-hosting"})
public class WebAdminInitializer implements ApplicationRunner {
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
		if (email == null || email.isBlank() || password == null || password.isBlank()) {
			throw new IllegalStateException(
					"Для профиля web обязательны APP_ADMIN_EMAIL и APP_ADMIN_PASSWORD. "
					+ "Пример: APP_ADMIN_EMAIL=admin@example.com "
					+ "APP_ADMIN_PASSWORD=<strong-password>"
			);
		}
		adminBootstrapService.createIfMissing(email, password);
	}
}

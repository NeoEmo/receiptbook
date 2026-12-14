package hexletstd.mypet.receiptbook.config;

import java.util.List;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

/**
 * Проверяет валидацию учётных данных администратора из окружения.
 */
class WebAdminInitializerTest {
	@Test
	void rejectsMissingCredentials() {
		Assertions.assertThrows(IllegalStateException.class, () -> WebAdminInitializer.validateCredentials(
				"",
				""
		));
		Assertions.assertThrows(IllegalStateException.class, () -> WebAdminInitializer.validateCredentials(
				"admin@example.com",
				"   "
		));
		Assertions.assertThrows(IllegalStateException.class, () -> WebAdminInitializer.validateCredentials(
				null,
				"selfhosting-password"
		));
	}

	@Test
	void rejectsShortPassword() {
		Assertions.assertThrows(IllegalStateException.class, () -> WebAdminInitializer.validateCredentials(
				"admin@example.com",
				"short"
		));
		Assertions.assertThrows(IllegalStateException.class, () -> WebAdminInitializer.validateCredentials(
				"admin@example.com",
				"12345678901"
		));
	}

	@Test
	void rejectsDictionaryPasswords() {
		for (String weak : List.of("change-me-too", "password123456", "qwerty123456", "123456789012")) {
			Assertions.assertThrows(
					IllegalStateException.class,
					() -> WebAdminInitializer.validateCredentials("admin@example.com", weak),
					"должен быть отклонён: " + weak
			);
		}
	}

	@Test
	void acceptsStrongPassword() {
		Assertions.assertDoesNotThrow(() -> WebAdminInitializer.validateCredentials(
				"admin@example.com",
				"selfhosting-password"
		));
	}
}

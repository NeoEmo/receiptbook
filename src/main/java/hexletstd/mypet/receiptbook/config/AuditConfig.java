package hexletstd.mypet.receiptbook.config;

import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import java.util.Optional;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;

/**
 * Настройка аудита авторства сущностей.
 */
@Configuration
public class AuditConfig {
	/**
	 * Возвращает ID текущего пользователя для {@code @CreatedBy}/{@code @LastModifiedBy}.
	 *
	 * @param currentUser текущий пользователь
	 * @return поставщик ID автора
	 */
	@Bean
	public AuditorAware<Long> auditorAware(CurrentUser currentUser) {
		return () -> Optional.ofNullable(currentUser.getOrNull()).map(User::getId);
	}
}

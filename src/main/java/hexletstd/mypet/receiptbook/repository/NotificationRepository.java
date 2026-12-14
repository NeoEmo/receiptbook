package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.Notification;
import hexletstd.mypet.receiptbook.model.enums.NotificationTargetType;
import hexletstd.mypet.receiptbook.model.enums.NotificationType;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
	Page<Notification> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

	long countByUserIdAndReadAtIsNull(Long userId);

	Optional<Notification> findByIdAndUserId(Long id, Long userId);

	/**
	 * Проверяет, есть ли у пользователя непрочитанное уведомление указанного типа по объекту.
	 *
	 * @param userId идентификатор пользователя
	 * @param type тип уведомления
	 * @param targetType тип объекта
	 * @param targetId идентификатор объекта
	 * @return {@code true}, если непрочитанное уведомление уже есть
	 */
	boolean existsByUserIdAndTypeAndTargetTypeAndTargetIdAndReadAtIsNull(
			Long userId,
			NotificationType type,
			NotificationTargetType targetType,
			Long targetId
	);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query(
			"UPDATE Notification n SET n.readAt = :readAt" + " WHERE n.user.id = :userId AND n.readAt IS NULL"
	)
	int markAllRead(@Param("userId") Long userId, @Param("readAt") Instant readAt);
}

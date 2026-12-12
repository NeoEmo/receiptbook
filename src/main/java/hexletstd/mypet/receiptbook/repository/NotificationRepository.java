package hexletstd.mypet.receiptbook.repository;

import hexletstd.mypet.receiptbook.model.Notification;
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

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query(
			"UPDATE Notification n SET n.readAt = :readAt" + " WHERE n.user.id = :userId AND n.readAt IS NULL"
	)
	int markAllRead(@Param("userId") Long userId, @Param("readAt") Instant readAt);
}

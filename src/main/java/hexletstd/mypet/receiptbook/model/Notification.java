package hexletstd.mypet.receiptbook.model;

import hexletstd.mypet.receiptbook.model.enums.NotificationTargetType;
import hexletstd.mypet.receiptbook.model.enums.NotificationType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * In-app уведомление пользователя.
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Table(name = "notifications")
public class Notification extends SuperObject {
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false)
	private User user;
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 32)
	private NotificationType type;
	@Column(nullable = false, length = 4000)
	private String payload;
	@Enumerated(EnumType.STRING)
	@Column(name = "target_type", length = 32)
	private NotificationTargetType targetType;
	@Column(name = "target_id")
	private Long targetId;
	@CreatedDate
	private Instant createdAt;
	private Instant readAt;
}

package hexletstd.mypet.receiptbook.dto.notification;

import hexletstd.mypet.receiptbook.model.enums.NotificationTargetType;
import hexletstd.mypet.receiptbook.model.enums.NotificationType;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class NotificationDTO {
	private Long id;
	private NotificationType type;
	private String payload;
	private NotificationTargetType targetType;
	private Long targetId;
	private Instant createdAt;
	private Instant readAt;
}

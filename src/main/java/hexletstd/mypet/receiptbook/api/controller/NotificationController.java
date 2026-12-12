package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.dto.common.PageDTO;
import hexletstd.mypet.receiptbook.dto.notification.NotificationDTO;
import hexletstd.mypet.receiptbook.dto.notification.UnreadCountDTO;
import hexletstd.mypet.receiptbook.security.CurrentUser;
import hexletstd.mypet.receiptbook.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * In-app уведомления.
 */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
	private final NotificationService notificationService;
	private final CurrentUser currentUser;

	public NotificationController(NotificationService notificationService, CurrentUser currentUser) {
		this.notificationService = notificationService;
		this.currentUser = currentUser;
	}

	@GetMapping
	public ResponseEntity<PageDTO<NotificationDTO>> findAll(
			@RequestParam(defaultValue = "1") int page,
			@RequestParam(defaultValue = "20") int size
	) {
		return ResponseEntity.ok(notificationService.findAll(currentUser.require(), page, size));
	}

	@GetMapping("/unread-count")
	public ResponseEntity<UnreadCountDTO> unreadCount() {
		UnreadCountDTO dto = new UnreadCountDTO();
		dto.setCount(notificationService.unreadCount(currentUser.require()));
		return ResponseEntity.ok(dto);
	}

	@PostMapping("/{id}/read")
	public ResponseEntity<NotificationDTO> markRead(@PathVariable Long id) {
		return ResponseEntity.ok(notificationService.markRead(id, currentUser.require()));
	}

	@PostMapping("/read-all")
	public ResponseEntity<Void> markAllRead() {
		notificationService.markAllRead(currentUser.require());
		return ResponseEntity.noContent().build();
	}
}

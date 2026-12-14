package hexletstd.mypet.receiptbook.dto.draft;

import java.time.LocalDateTime;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Представление временного рецепта (черновика) со скриншотами.
 * <p>
 * {@code expiresAt} вычисляется на сервере как «дата создания + срок жизни».
 * Фронтенд считает по нему, сколько дней осталось до удаления.
 */
@Getter
@Setter
public class RecipeDraftDTO {
	private Long id;
	private LocalDateTime createdAt;
	private LocalDateTime expiresAt;
	private List<RecipeDraftScreenshotDTO> screenshots;
}

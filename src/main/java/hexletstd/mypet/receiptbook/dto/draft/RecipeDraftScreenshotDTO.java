package hexletstd.mypet.receiptbook.dto.draft;

import lombok.Getter;
import lombok.Setter;

/**
 * Скриншот черновика рецепта.
 */
@Getter
@Setter
public class RecipeDraftScreenshotDTO {
	private Long id;
	private String url;
	private int sortOrder;
	private long sizeBytes;
}

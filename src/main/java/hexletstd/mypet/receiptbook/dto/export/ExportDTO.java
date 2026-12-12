package hexletstd.mypet.receiptbook.dto.export;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Личный экспорт данных пользователя.
 */
@Getter
@Setter
public class ExportDTO {
	private int formatVersion = 1;
	private Instant exportedAt;
	private String userEmail;
	private List<ExportBookDTO> books = new ArrayList<>();
	private List<ExportFavoriteDTO> favorites = new ArrayList<>();
}

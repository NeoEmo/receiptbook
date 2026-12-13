package hexletstd.mypet.receiptbook.dto.export;

import com.fasterxml.jackson.annotation.JsonInclude;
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
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ExportDTO {
	private int formatVersion = 1;
	private boolean anonymized;
	private Instant exportedAt;
	private String userEmail;
	private List<ExportBookDTO> books = new ArrayList<>();
	private List<ExportFavoriteDTO> favorites = new ArrayList<>();
}

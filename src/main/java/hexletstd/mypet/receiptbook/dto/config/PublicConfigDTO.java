package hexletstd.mypet.receiptbook.dto.config;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

/**
 * Публичные настройки, безопасные для отдачи фронтенду.
 */
@Getter
@Setter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PublicConfigDTO {
	/**
	 * URL веб-интерфейса Mailpit или {@code null}, если Mailpit выключен.
	 */
	private String mailpitUrl;
	/**
	 * Разрешённые идентификаторы шрифтов для {@code fontFamily} книги и рецепта.
	 */
	private List<String> fontFamilies;
}

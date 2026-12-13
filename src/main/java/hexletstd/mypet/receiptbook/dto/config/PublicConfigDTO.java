package hexletstd.mypet.receiptbook.dto.config;

import com.fasterxml.jackson.annotation.JsonInclude;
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
}

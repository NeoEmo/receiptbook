package hexletstd.mypet.receiptbook.config;

import hexletstd.mypet.receiptbook.model.FontFamilies;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Настройки каталога шрифтов оформления.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.fonts")
public class FontProperties {
	/**
	 * Разрешённые идентификаторы шрифтов. Всегда содержит {@code DEFAULT}.
	 */
	private List<String> allowed = new ArrayList<>(FontFamilies.DEFAULTS);
}

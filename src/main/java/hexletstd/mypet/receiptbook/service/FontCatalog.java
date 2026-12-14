package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.FontProperties;
import hexletstd.mypet.receiptbook.exceptions.FieldValidationException;
import hexletstd.mypet.receiptbook.model.FontFamilies;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Каталог шрифтов оформления книги и рецепта.
 * <p>
 * Единственное место, где проверяется {@code fontFamily}. Набор берётся из
 * конфигурации {@code app.fonts.allowed}, поэтому каталог можно расширить
 * без правки мапперов; {@code DEFAULT} разрешён всегда.
 */
@Component
public class FontCatalog {
	private final List<String> allowed;
	private final Set<String> allowedSet;

	public FontCatalog(FontProperties properties) {
		Set<String> configured = new LinkedHashSet<>();
		if (properties.getAllowed() != null) {
			for (String value : properties.getAllowed()) {
				if (value != null && !value.isBlank()) {
					configured.add(normalizeKey(value));
				}
			}
		}
		if (configured.isEmpty()) {
			configured.addAll(FontFamilies.DEFAULTS);
		}
		configured.add(FontFamilies.DEFAULT);
		this.allowed = List.copyOf(configured);
		this.allowedSet = Set.copyOf(configured);
	}

	/**
	 * Возвращает разрешённые идентификаторы в порядке объявления.
	 *
	 * @return список шрифтов, начиная с {@code DEFAULT}
	 */
	public List<String> allowed() {
		return allowed;
	}

	/**
	 * Проверяет значение из запроса и приводит его к каноническому виду.
	 * <p>
	 * Пустое значение означает {@code DEFAULT}.
	 *
	 * @param value идентификатор из запроса
	 * @return канонический идентификатор
	 * @throws FieldValidationException если идентификатор не входит в каталог
	 */
	public String resolve(String value) {
		if (value == null || value.isBlank()) {
			return FontFamilies.DEFAULT;
		}
		String id = normalizeKey(value);
		if (!allowedSet.contains(id)) {
			throw new FieldValidationException(Map.of(
					"fontFamily",
					"Unknown font family: " + value + ". Allowed: " + String.join(", ", allowed)
			));
		}
		return id;
	}

	/**
	 * Приводит значение к каноническому виду без ошибки: неизвестный шрифт заменяется
	 * на {@code DEFAULT}. Нужен для импорта, где чужой идентификатор не должен ломать
	 * весь файл.
	 *
	 * @param value идентификатор из файла
	 * @return канонический идентификатор или {@code DEFAULT}
	 */
	public String normalize(String value) {
		if (value == null || value.isBlank()) {
			return FontFamilies.DEFAULT;
		}
		String id = normalizeKey(value);
		return allowedSet.contains(id) ? id : FontFamilies.DEFAULT;
	}

	/**
	 * Проверяет, входит ли значение в каталог.
	 *
	 * @param value идентификатор
	 * @return {@code true}, если шрифт разрешён
	 */
	public boolean isAllowed(String value) {
		return value != null && allowedSet.contains(normalizeKey(value));
	}

	private static String normalizeKey(String value) {
		return value.trim().toUpperCase(Locale.ROOT);
	}
}

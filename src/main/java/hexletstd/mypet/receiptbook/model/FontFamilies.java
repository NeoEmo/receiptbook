package hexletstd.mypet.receiptbook.model;

import java.util.List;

/**
 * Известные идентификаторы шрифтов оформления книги и рецепта.
 * <p>
 * Хранятся строкой, а не enum: набор шрифтов задаётся конфигурацией
 * {@code app.fonts.allowed} и может расширяться без пересборки мапперов.
 * Значения по умолчанию совпадают с каталогом фронтенда (Fontsource).
 */
public final class FontFamilies {
	/**
	 * Шрифт приложения по умолчанию.
	 */
	public static final String DEFAULT = "DEFAULT";
	public static final String INTER = "INTER";
	public static final String MANROPE = "MANROPE";
	public static final String GOLOS_TEXT = "GOLOS_TEXT";
	public static final String LITERATA = "LITERATA";
	public static final String LORA = "LORA";
	public static final String PT_SERIF = "PT_SERIF";
	public static final String SOURCE_SERIF_4 = "SOURCE_SERIF_4";
	public static final String JETBRAINS_MONO = "JETBRAINS_MONO";
	public static final String CAVEAT = "CAVEAT";
	public static final String NEUCHA = "NEUCHA";
	/**
	 * Набор шрифтов по умолчанию: {@code DEFAULT} и десять шрифтов каталога.
	 */
	public static final List<String> DEFAULTS = List.of(
			DEFAULT,
			INTER,
			MANROPE,
			GOLOS_TEXT,
			LITERATA,
			LORA,
			PT_SERIF,
			SOURCE_SERIF_4,
			JETBRAINS_MONO,
			CAVEAT,
			NEUCHA
	);

	private FontFamilies() {
	}
}

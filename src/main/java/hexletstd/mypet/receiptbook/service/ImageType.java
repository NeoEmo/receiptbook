package hexletstd.mypet.receiptbook.service;

/**
 * Поддерживаемые типы изображений.
 */
enum ImageType {
	PNG("png", "image/png"),
	JPEG("jpg", "image/jpeg"),
	WEBP("webp", "image/webp"),;
	private final String extension;
	private final String contentType;

	ImageType(String extension, String contentType) {
		this.extension = extension;
		this.contentType = contentType;
	}

	String extension() {
		return extension;
	}

	String contentType() {
		return contentType;
	}
}

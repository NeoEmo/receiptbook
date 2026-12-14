package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.StorageProperties;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Локальное хранение иконок книг и рецептов.
 */
@Service
public class FileStorageService {
	private static final Pattern FILE_URL =
			Pattern.compile("^.*/api/files/([0-9a-fA-F-]{36}\\.(?:png|jpg|webp))$");
	private static final Pattern BOOK_ICON_URL = Pattern.compile("^.*/api/books/(\\d+)/icon$");
	private static final Pattern RECIPE_ICON_URL = Pattern.compile("^.*/api/recipes/(\\d+)/icon$");
	private static final Pattern FILE_NAME = Pattern.compile("[0-9a-fA-F-]{36}\\.(?:png|jpg|webp)");
	private final Path root;
	private final StorageProperties properties;

	public FileStorageService(StorageProperties properties) throws IOException {
		this.properties = properties;
		this.root = Path.of(properties.getUploadDir()).toAbsolutePath().normalize();
		Files.createDirectories(root);
	}

	/**
	 * Сохраняет изображение с общими лимитами и возвращает публичный URL.
	 *
	 * @param file изображение
	 * @return URL файла
	 */
	public String storeImage(MultipartFile file) {
		return storeImage(file, properties.getMaxSizeBytes(), properties.getMaxDimension()).url();
	}

	/**
	 * Сохраняет изображение с явными лимитами размера и сторон.
	 *
	 * @param file изображение
	 * @param maxBytes максимальный размер файла в байтах
	 * @param maxDimension максимальная сторона изображения в пикселях
	 * @return URL файла и его размер
	 */
	public StoredImage storeImage(MultipartFile file, long maxBytes, int maxDimension) {
		ImageType type = validateAndDetect(file, maxBytes, maxDimension);
		String filename = UUID.randomUUID() + "." + type.extension();
		Path target = root.resolve(filename).normalize();
		if (!target.startsWith(root)) {
			throw new BadRequestException("Invalid file name");
		}
		try (InputStream input = file.getInputStream()) {
			Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
		} catch (IOException e) {
			throw new IllegalStateException("Failed to store image", e);
		}
		return new StoredImage("/api/files/" + filename, file.getSize());
	}

	/**
	 * Находит файл по публичному URL, включая старые URL иконок.
	 *
	 * @param url URL из DTO
	 * @return файл или пусто
	 */
	public Optional<StoredFile> findByUrl(String url) {
		if (url == null || url.isBlank()) {
			return Optional.empty();
		}
		Matcher fileMatcher = FILE_URL.matcher(url);
		if (fileMatcher.matches()) {
			return findByFilename(fileMatcher.group(1));
		}
		Matcher bookMatcher = BOOK_ICON_URL.matcher(url);
		if (bookMatcher.matches()) {
			return findPrefix("book-" + bookMatcher.group(1));
		}
		Matcher recipeMatcher = RECIPE_ICON_URL.matcher(url);
		if (recipeMatcher.matches()) {
			return findPrefix("recipe-" + recipeMatcher.group(1));
		}
		return Optional.empty();
	}

	/**
	 * Находит файл по имени.
	 *
	 * @param filename имя файла
	 * @return файл или пусто
	 */
	public Optional<StoredFile> findByFilename(String filename) {
		if (filename == null || !FILE_NAME.matcher(filename).matches()) {
			return Optional.empty();
		}
		Path path = root.resolve(filename).normalize();
		if (!path.startsWith(root) || !Files.isRegularFile(path)) {
			return Optional.empty();
		}
		return Optional.of(new StoredFile(path, contentType(path)));
	}

	/**
	 * Удаляет файл по URL, включая старые URL иконок.
	 *
	 * @param url URL из DTO
	 */
	public void deleteByUrl(String url) {
		if (url == null || url.isBlank()) {
			return;
		}
		Matcher fileMatcher = FILE_URL.matcher(url);
		if (fileMatcher.matches()) {
			deleteFilename(fileMatcher.group(1));
			return;
		}
		Matcher bookMatcher = BOOK_ICON_URL.matcher(url);
		if (bookMatcher.matches()) {
			deletePrefix("book-" + bookMatcher.group(1));
			return;
		}
		Matcher recipeMatcher = RECIPE_ICON_URL.matcher(url);
		if (recipeMatcher.matches()) {
			deletePrefix("recipe-" + recipeMatcher.group(1));
		}
	}

	private ImageType validateAndDetect(MultipartFile file, long maxBytes, int maxDimension) {
		if (file == null || file.isEmpty()) {
			throw new BadRequestException("Image file is required");
		}
		if (file.getSize() > maxBytes) {
			throw new BadRequestException("Image is too large");
		}
		byte[] bytes;
		try {
			bytes = file.getBytes();
		} catch (IOException e) {
			throw new BadRequestException("Failed to read image");
		}
		ImageType type = detectType(bytes);
		validateDimensions(bytes, type, maxDimension);
		return type;
	}

	private void validateDimensions(byte[] bytes, ImageType type, int maxDimension) {
		if (type == ImageType.WEBP) {
			return;
		}
		try (InputStream input = new ByteArrayInputStream(bytes)) {
			BufferedImage image = ImageIO.read(input);
			if (image == null) {
				throw new BadRequestException("Unsupported image format");
			}
			if (image.getWidth() > maxDimension || image.getHeight() > maxDimension) {
				throw new BadRequestException("Image dimensions are too large");
			}
		} catch (IOException e) {
			throw new BadRequestException("Failed to read image");
		}
	}

	private ImageType detectType(byte[] bytes) {
		if (bytes.length >= 8
				&& (bytes[0] & 0xFF) == 0x89
				&& bytes[1] == 0x50
				&& bytes[2] == 0x4E
				&& bytes[3] == 0x47
				&& bytes[4] == 0x0D
				&& bytes[5] == 0x0A
				&& bytes[6] == 0x1A
				&& bytes[7] == 0x0A) {
			return ImageType.PNG;
		}
		if (bytes.length >= 3
				&& (bytes[0] & 0xFF) == 0xFF
				&& (bytes[1] & 0xFF) == 0xD8
				&& (bytes[2] & 0xFF) == 0xFF) {
			return ImageType.JPEG;
		}
		if (bytes.length >= 12
				&& bytes[0] == 'R'
				&& bytes[1] == 'I'
				&& bytes[2] == 'F'
				&& bytes[3] == 'F'
				&& bytes[8] == 'W'
				&& bytes[9] == 'E'
				&& bytes[10] == 'B'
				&& bytes[11] == 'P') {
			return ImageType.WEBP;
		}
		throw new BadRequestException("Only PNG, JPEG and WebP images are supported");
	}

	private Optional<StoredFile> findPrefix(String baseName) {
		try (var files = Files.list(root)) {
			return files
				.filter(path -> path.getFileName().toString().startsWith(baseName + "."))
			 .findFirst()
			 .map(path -> new StoredFile(path, contentType(path)));
		} catch (IOException e) {
			throw new IllegalStateException("Failed to read stored files", e);
		}
	}

	private void deleteFilename(String filename) {
		if (!FILE_NAME.matcher(filename).matches()) {
			return;
		}
		Path path = root.resolve(filename).normalize();
		if (!path.startsWith(root)) {
			return;
		}
		try {
			Files.deleteIfExists(path);
		} catch (IOException e) {
			throw new IllegalStateException("Failed to delete stored file", e);
		}
	}

	private void deletePrefix(String baseName) {
		try (var files = Files.list(root)) {
			files
				.filter(path -> path.getFileName().toString().startsWith(baseName + "."))
			 .forEach(path -> {
				 try {
					 Files.deleteIfExists(path);
				 } catch (IOException e) {
					 throw new IllegalStateException("Failed to delete stored file", e);
				 }
			 });
		} catch (IOException e) {
			throw new IllegalStateException("Failed to read stored files", e);
		}
	}

	private String contentType(Path path) {
		String name = path.getFileName().toString();
		if (name.endsWith(".png")) {
			return ImageType.PNG.contentType();
		}
		if (name.endsWith(".jpg")) {
			return ImageType.JPEG.contentType();
		}
		if (name.endsWith(".webp")) {
			return ImageType.WEBP.contentType();
		}
		return "application/octet-stream";
	}
}

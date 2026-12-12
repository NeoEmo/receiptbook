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
import javax.imageio.ImageIO;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Локальное хранение иконок книг и рецептов.
 */
@Service
public class FileStorageService {
	private final Path root;
	private final StorageProperties properties;

	public FileStorageService(StorageProperties properties) throws IOException {
		this.properties = properties;
		this.root = Path.of(properties.getUploadDir()).toAbsolutePath().normalize();
		Files.createDirectories(root);
	}

	/**
	 * Сохраняет иконку книги.
	 *
	 * @param bookId идентификатор книги
	 * @param file изображение
	 * @return URL иконки
	 */
	public String storeBookIcon(Long bookId, MultipartFile file) {
		store("book-" + bookId, file);
		return "/api/books/" + bookId + "/icon";
	}

	/**
	 * Сохраняет иконку рецепта.
	 *
	 * @param recipeId идентификатор рецепта
	 * @param file изображение
	 * @return URL иконки
	 */
	public String storeRecipeIcon(Long recipeId, MultipartFile file) {
		store("recipe-" + recipeId, file);
		return "/api/recipes/" + recipeId + "/icon";
	}

	/**
	 * Находит иконку книги.
	 *
	 * @param bookId идентификатор книги
	 * @return файл или пусто
	 */
	public Optional<StoredFile> findBookIcon(Long bookId) {
		return find("book-" + bookId);
	}

	/**
	 * Находит иконку рецепта.
	 *
	 * @param recipeId идентификатор рецепта
	 * @return файл или пусто
	 */
	public Optional<StoredFile> findRecipeIcon(Long recipeId) {
		return find("recipe-" + recipeId);
	}

	/**
	 * Удаляет иконку книги.
	 *
	 * @param bookId идентификатор книги
	 */
	public void deleteBookIcon(Long bookId) {
		delete("book-" + bookId);
	}

	/**
	 * Удаляет иконку рецепта.
	 *
	 * @param recipeId идентификатор рецепта
	 */
	public void deleteRecipeIcon(Long recipeId) {
		delete("recipe-" + recipeId);
	}

	private void store(String baseName, MultipartFile file) {
		if (file == null || file.isEmpty()) {
			throw new BadRequestException("Image file is required");
		}
		if (file.getSize() > properties.getMaxSizeBytes()) {
			throw new BadRequestException("Image is too large");
		}
		byte[] bytes;
		try {
			bytes = file.getBytes();
		} catch (IOException e) {
			throw new BadRequestException("Failed to read image");
		}
		ImageType type = detectType(bytes);
		validateDimensions(bytes, type);
		delete(baseName);
		Path target = root.resolve(baseName + "." + type.extension()).normalize();
		if (!target.startsWith(root)) {
			throw new BadRequestException("Invalid file name");
		}
		try {
			Files.copy(new ByteArrayInputStream(bytes), target, StandardCopyOption.REPLACE_EXISTING);
		} catch (IOException e) {
			throw new IllegalStateException("Failed to store image", e);
		}
	}

	private void validateDimensions(byte[] bytes, ImageType type) {
		if (type == ImageType.WEBP) {
			return;
		}
		try (InputStream input = new ByteArrayInputStream(bytes)) {
			BufferedImage image = ImageIO.read(input);
			if (image == null) {
				throw new BadRequestException("Unsupported image format");
			}
			if (image.getWidth() > properties.getMaxDimension()
					|| image.getHeight() > properties.getMaxDimension()) {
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

	private Optional<StoredFile> find(String baseName) {
		try (var files = Files.list(root)) {
			return files
				.filter(path -> path.getFileName().toString().startsWith(baseName + "."))
			 .findFirst()
			 .map(path -> new StoredFile(path, contentType(path)));
		} catch (IOException e) {
			throw new IllegalStateException("Failed to read stored files", e);
		}
	}

	private void delete(String baseName) {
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

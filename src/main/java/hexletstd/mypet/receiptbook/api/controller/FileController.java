package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.service.FileStorageService;
import hexletstd.mypet.receiptbook.service.StoredFile;
import java.time.Duration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Публичная отдача загруженных файлов по случайному имени.
 */
@RestController
@RequestMapping("/api/files")
public class FileController {
	private final FileStorageService fileStorageService;

	public FileController(FileStorageService fileStorageService) {
		this.fileStorageService = fileStorageService;
	}

	@GetMapping("/{filename:.+}")
	public ResponseEntity<Resource> file(@PathVariable String filename) {
		StoredFile file = fileStorageService
			.findByFilename(filename)
		 .orElseThrow(() -> new ResourceNotFoundException("File not found"));
		return ResponseEntity
			.ok()
		 .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
		 .contentType(MediaType.parseMediaType(file.contentType()))
		 .body(new FileSystemResource(file.path()));
	}
}

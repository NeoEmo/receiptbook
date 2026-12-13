package hexletstd.mypet.receiptbook.api.controller;

import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Перенаправляет запросы к классическому favicon.ico на SVG-иконку фронтенда.
 */
@RestController
public class FaviconController {
	@GetMapping("/favicon.ico")
	public ResponseEntity<Void> favicon() {
		return ResponseEntity.status(HttpStatus.FOUND).location(URI.create("/favicon.svg")).build();
	}
}

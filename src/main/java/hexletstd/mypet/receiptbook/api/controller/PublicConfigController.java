package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.config.AppMailProperties;
import hexletstd.mypet.receiptbook.dto.config.PublicConfigDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Публичная конфигурация для фронтенда.
 */
@RestController
@RequestMapping("/api/config")
public class PublicConfigController {
	private final AppMailProperties mailProperties;

	public PublicConfigController(AppMailProperties mailProperties) {
		this.mailProperties = mailProperties;
	}

	@GetMapping("/public")
	public ResponseEntity<PublicConfigDTO> publicConfig() {
		PublicConfigDTO dto = new PublicConfigDTO();
		if (mailProperties.getMailpit().isEnabled()
				&& mailProperties.getMailpit().getPublicUrl() != null
				&& !mailProperties.getMailpit().getPublicUrl().isBlank()) {
			dto.setMailpitUrl(mailProperties.getMailpit().getPublicUrl());
		}
		return ResponseEntity.ok(dto);
	}
}

package hexletstd.mypet.receiptbook.api.controller;

import hexletstd.mypet.receiptbook.config.AppMailProperties;
import hexletstd.mypet.receiptbook.config.AuthProperties;
import hexletstd.mypet.receiptbook.dto.config.PublicConfigDTO;
import hexletstd.mypet.receiptbook.service.FontCatalog;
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
	private final AuthProperties authProperties;
	private final FontCatalog fontCatalog;

	public PublicConfigController(
			AppMailProperties mailProperties,
			AuthProperties authProperties,
			FontCatalog fontCatalog
	) {
		this.mailProperties = mailProperties;
		this.authProperties = authProperties;
		this.fontCatalog = fontCatalog;
	}

	@GetMapping("/public")
	public ResponseEntity<PublicConfigDTO> publicConfig() {
		PublicConfigDTO dto = new PublicConfigDTO();
		if (authProperties.isEmailVerificationEnabled()
				&& mailProperties.getMailpit().isEnabled()
				&& mailProperties.getMailpit().getPublicUrl() != null
				&& !mailProperties.getMailpit().getPublicUrl().isBlank()) {
			dto.setMailpitUrl(mailProperties.getMailpit().getPublicUrl());
		}
		dto.setFontFamilies(fontCatalog.allowed());
		return ResponseEntity.ok(dto);
	}
}

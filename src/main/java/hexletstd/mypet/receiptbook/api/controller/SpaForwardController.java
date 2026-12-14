package hexletstd.mypet.receiptbook.api.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Отдаёт SPA-страницу фронтенда для клиентских маршрутов React Router.
 * <p>
 * Статика собирается в {@code src/main/resources/static} на этапе Docker-сборки.
 * Все перечисленные маршруты не пересекаются с API, которое живёт под {@code /api}.
 */
@Controller
public class SpaForwardController {
	@GetMapping({
			"/",
			"/books/**",
			"/recipes/**",
			"/tags/**",
			"/login",
			"/register",
			"/profile",
			"/verify-email",
			"/favorites",
			"/notifications",
			"/settings",
			"/proposals/**",
			"/recipe-drafts/**",
			"/admin/**",
	})
	public String forwardToIndex() {
		return "forward:/index.html";
	}
}

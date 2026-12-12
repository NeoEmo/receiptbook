package hexletstd.mypet.receiptbook.security;

import hexletstd.mypet.receiptbook.config.RateLimitProperties;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

/**
 * Определяет IP клиента для rate limiting.
 */
@Component
public class ClientIpResolver {
	private final RateLimitProperties properties;

	public ClientIpResolver(RateLimitProperties properties) {
		this.properties = properties;
	}

	/**
	 * Возвращает IP клиента.
	 *
	 * @param request текущий запрос
	 * @return IP-адрес
	 */
	public String resolve(HttpServletRequest request) {
		if (properties.isTrustForwardedHeaders()) {
			String forwarded = request.getHeader("X-Forwarded-For");
			if (forwarded != null && !forwarded.isBlank()) {
				return forwarded.split(",")[0].trim();
			}
		}
		return request.getRemoteAddr();
	}
}

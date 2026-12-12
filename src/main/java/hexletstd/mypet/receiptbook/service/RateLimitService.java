package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.config.RateLimitProperties;
import hexletstd.mypet.receiptbook.exceptions.TooManyRequestsException;
import java.time.Duration;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

/**
 * Простой in-memory rate limiter для одного инстанса приложения.
 */
@Service
public class RateLimitService {
	private final RateLimitProperties properties;
	private final ConcurrentHashMap<String, Counter> counters = new ConcurrentHashMap<>();

	public RateLimitService(RateLimitProperties properties) {
		this.properties = properties;
	}

	/**
	 * Проверяет лимит попыток логина с IP.
	 *
	 * @param ip IP-адрес клиента
	 */
	public void checkLoginIp(String ip) {
		checkAndIncrement(key("login:ip", ip), properties.getLoginIpLimit(), properties.getLoginWindow());
	}

	/**
	 * Проверяет, не заблокирован ли email после неудачных попыток.
	 *
	 * @param email email пользователя
	 */
	public void assertLoginEmailAllowed(String email) {
		if (!properties.isEnabled()) {
			return;
		}
		String key = key("login:email", normalize(email));
		Counter counter = counters.get(key);
		if (counter == null) {
			return;
		}
		if (isExpired(counter, properties.getLoginWindow())) {
			counters.remove(key, counter);
			return;
		}
		if (counter.count() >= properties.getLoginEmailLimit()) {
			throw tooManyRequests(counter, properties.getLoginWindow());
		}
	}

	/**
	 * Учитывает неудачную попытку логина.
	 *
	 * @param email email пользователя
	 */
	public void recordLoginFailure(String email) {
		if (!properties.isEnabled()) {
			return;
		}
		String key = key("login:email", normalize(email));
		increment(key, properties.getLoginWindow());
	}

	/**
	 * Сбрасывает счётчик неудачных попыток после успешного входа.
	 *
	 * @param email email пользователя
	 */
	public void clearLoginFailures(String email) {
		counters.remove(key("login:email", normalize(email)));
	}

	/**
	 * Проверяет лимит регистраций с IP.
	 *
	 * @param ip IP-адрес клиента
	 */
	public void checkRegisterIp(String ip) {
		checkAndIncrement(
				key("register:ip", ip),
				properties.getRegisterIpLimit(),
				properties.getRegisterWindow()
		);
	}

	/**
	 * Проверяет лимит повторных писем на email.
	 *
	 * @param email email пользователя
	 */
	public void checkResendEmail(String email) {
		checkAndIncrement(
				key("resend:email", normalize(email)),
				properties.getResendEmailLimit(),
				properties.getResendWindow()
		);
	}

	/**
	 * Проверяет лимит повторных писем с IP.
	 *
	 * @param ip IP-адрес клиента
	 */
	public void checkResendIp(String ip) {
		checkAndIncrement(key("resend:ip", ip), properties.getResendIpLimit(), properties.getResendWindow());
	}

	private void checkAndIncrement(String key, int limit, Duration window) {
		if (!properties.isEnabled()) {
			return;
		}
		Counter counter = increment(key, window);
		if (counter.count() > limit) {
			throw tooManyRequests(counter, window);
		}
	}

	private Counter increment(String key, Duration window) {
		long now = System.currentTimeMillis();
		return counters.compute(key, (ignored, existing) -> {
			if (existing == null || isExpired(existing, window)) {
				return new Counter(now, 1);
			}
			return new Counter(existing.windowStart(), existing.count() + 1);
		});
	}

	private boolean isExpired(Counter counter, Duration window) {
		return counter.windowStart() + window.toMillis() <= System.currentTimeMillis();
	}

	private TooManyRequestsException tooManyRequests(Counter counter, Duration window) {
		long remainingMillis = counter.windowStart() + window.toMillis() - System.currentTimeMillis();
		long retryAfter = Math.max(1, (remainingMillis + 999) / 1000);
		return new TooManyRequestsException("Too many requests, try again later", retryAfter);
	}

	private String key(String prefix, String value) {
		return prefix + ":" + value;
	}

	private String normalize(String value) {
		return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
	}

	private record Counter(long windowStart, int count) {}
}

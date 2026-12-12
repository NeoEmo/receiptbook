package hexletstd.mypet.receiptbook.api;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.transaction.annotation.Transactional;

/**
 * Проверяет in-memory rate limiting для auth-эндпоинтов.
 */
@SpringBootTest(properties = {
		"app.rate-limit.enabled=true",
		"app.rate-limit.trust-forwarded-headers=true",
		"app.rate-limit.login-ip-limit=10",
		"app.rate-limit.login-email-limit=2",
		"app.rate-limit.register-ip-limit=2",
		"app.rate-limit.resend-email-limit=2",
		"app.rate-limit.resend-ip-limit=2",
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class RateLimitIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;

	@Test
	void loginIsLimitedByIpAndEmail() throws Exception {
		String ip = uniqueIp();
		String email = uniqueEmail();
		register(email, ip);

		for (int attempt = 0; attempt < 2; attempt++) {
			mockMvc
				.perform(MockMvcRequestBuilders
			 	.post("/api/auth/login")
			  .header("X-Forwarded-For", ip)
			  .contentType(MediaType.APPLICATION_JSON)
			  .content("{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}")
			 )
			 .andExpect(MockMvcResultMatchers.status().isUnauthorized());
		}

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/login")
		  .header("X-Forwarded-For", ip)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().is(429))
		 .andExpect(MockMvcResultMatchers.header().exists("Retry-After"));
	}

	@Test
	void registrationIsLimitedByIp() throws Exception {
		String ip = uniqueIp();
		register(uniqueEmail(), ip);
		register(uniqueEmail(), ip);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users")
		  .header("X-Forwarded-For", ip)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(registerBody(uniqueEmail()))
		 )
		 .andExpect(MockMvcResultMatchers.status().is(429));
	}

	@Test
	void resendVerificationIsLimitedByEmail() throws Exception {
		String ip = uniqueIp();
		String email = uniqueEmail();

		for (int attempt = 0; attempt < 2; attempt++) {
			mockMvc
				.perform(MockMvcRequestBuilders
			 	.post("/api/auth/resend-verification")
			  .header("X-Forwarded-For", ip)
			  .contentType(MediaType.APPLICATION_JSON)
			  .content("{\"email\":\"" + email + "\"}")
			 )
			 .andExpect(MockMvcResultMatchers.status().isAccepted());
		}

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/resend-verification")
		  .header("X-Forwarded-For", ip)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"email\":\"" + email + "\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().is(429));
	}

	private void register(String email, String ip) throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users")
		  .header("X-Forwarded-For", ip)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(registerBody(email))
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated());
	}

	private String registerBody(String email) {
		return """
				{
				"fullName": "Пользователь",
				"email": "%s",
				"password": "%s"
				}
				"""
			.formatted(email, PASSWORD);
	}

	private String uniqueEmail() {
		return "rate-" + UUID.randomUUID() + "@example.com";
	}

	private String uniqueIp() {
		return "10."
				+ (int) (Math.random() * 200)
				+ "."
				+ (int) (Math.random() * 200)
				+ "."
				+ (int) (Math.random() * 200);
	}
}

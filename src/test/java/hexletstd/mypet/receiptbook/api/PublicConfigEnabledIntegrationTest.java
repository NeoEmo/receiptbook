package hexletstd.mypet.receiptbook.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

/**
 * Проверяет публичную конфигурацию при включённом подтверждении email.
 */
@SpringBootTest(properties = {
		"app.mail.mailpit.enabled=true",
		"app.auth.email-verification-enabled=true",
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PublicConfigEnabledIntegrationTest {
	@Autowired
	private MockMvc mockMvc;

	@Test
	void publicConfigExposesMailpitUrlWhenVerificationEnabled() throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/config/public"))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.mailpitUrl").value("http://localhost:8025"));
	}
}

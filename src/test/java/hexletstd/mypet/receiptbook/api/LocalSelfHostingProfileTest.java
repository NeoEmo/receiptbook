package hexletstd.mypet.receiptbook.api;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Проверяет профиль {@code local-self-hosting}: PostgreSQL-миграции, обязательный
 * администратор из окружения и рабочий API. Если Docker недоступен, тест пропускается.
 */
@SpringBootTest(properties = {
		"app.admin.email=admin@selfhosting.test",
		"app.admin.password=selfhosting-password",
})
@AutoConfigureMockMvc
@ActiveProfiles("local-self-hosting")
@Testcontainers(disabledWithoutDocker = true)
class LocalSelfHostingProfileTest {
	@Container
	static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;

	@DynamicPropertySource
	static void datasource(DynamicPropertyRegistry registry) {
		registry.add("spring.datasource.url", postgres::getJdbcUrl);
		registry.add("spring.datasource.username", postgres::getUsername);
		registry.add("spring.datasource.password", postgres::getPassword);
		registry.add("spring.datasource.driver-class-name", postgres::getDriverClassName);
	}

	@Test
	void contextLoadsAndAdminFromEnvironmentCanLogIn() throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books"))
		 .andExpect(MockMvcResultMatchers.status().isOk());

		MvcResult login = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/login")
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(
				  """
					{
					"email": "admin@selfhosting.test",
					"password": "selfhosting-password"
					}
					"""
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();

		JsonNode token = objectMapper.readTree(login.getResponse().getContentAsString(StandardCharsets.UTF_8));
		Assertions.assertFalse(token.get("token").asText().isBlank());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/users/me")
		  .header("Authorization", "Bearer " + token.get("token").asText())
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.role").value("ADMIN"));
	}
}

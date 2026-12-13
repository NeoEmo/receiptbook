package hexletstd.mypet.receiptbook.api;

import hexletstd.mypet.receiptbook.service.AdminBootstrapService;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * Проверяет приватность тегов: теги недоступных приватных книг скрываются.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class TagPrivacyIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;
	@Autowired
	private AdminBootstrapService adminBootstrapService;

	@Test
	void tagsFromPrivateBooksAreHiddenFromOutsiders() throws Exception {
		String ownerEmail = uniqueEmail();
		String otherEmail = uniqueEmail();
		String collaboratorEmail = uniqueEmail();
		String adminEmail = uniqueEmail();
		register(ownerEmail);
		register(otherEmail);
		register(collaboratorEmail);
		adminBootstrapService.createIfMissing(adminEmail, PASSWORD);
		String ownerToken = login(ownerEmail);
		String otherToken = login(otherEmail);
		String collaboratorToken = login(collaboratorEmail);
		String adminToken = login(adminEmail);

		String secretTag = "Секрет " + UUID.randomUUID();
		String publicTag = "Публичный " + UUID.randomUUID();
		String unusedTag = "Пустой " + UUID.randomUUID();
		long secretTagId = createTag(ownerToken, secretTag);
		long publicTagId = createTag(ownerToken, publicTag);
		createTag(ownerToken, unusedTag);
		long privateBookId = createBook(ownerToken, "Приватная тег-книга", "PRIVATE", secretTagId);
		createBook(ownerToken, "Публичная тег-книга", "PUBLIC", publicTagId);

		assertSearchContains(secretTag, 0);
		assertSearchContains(publicTag, 1);
		assertSearchContains(unusedTag, 1);
		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/tags/{id}", secretTagId))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		assertSearchContains(secretTag, 1, ownerToken);
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/tags/{id}", secretTagId)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());

		assertSearchContains(secretTag, 0, otherToken);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/collaborators", privateBookId)
		  .header("Authorization", "Bearer " + ownerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"email": "%s",
					"permissions": ["READ"]
					}
					"""
		  	.formatted(collaboratorEmail)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated());
		assertSearchContains(secretTag, 1, collaboratorToken);

		assertSearchContains(secretTag, 1, adminToken);
	}

	private void assertSearchContains(String tag, int expected) throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/tags").param("q", tag))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.length()").value(expected));
	}

	private void assertSearchContains(String tag, int expected, String token) throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/tags")
		  .param("q", tag)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.length()").value(expected));
	}

	private MvcResult register(String email) throws Exception {
		return mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users")
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"fullName": "Пользователь",
					"email": "%s",
					"password": "%s"
					}
					"""
		  	.formatted(email, PASSWORD)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
	}

	private String login(String email) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/login")
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"email": "%s",
					"password": "%s"
					}
					"""
		  	.formatted(email, PASSWORD)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		return objectMapper
			.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8))
		 .get("token")
		 .asText();
	}

	private long createTag(String token, String title) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/tags")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"" + title + "\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return objectMapper
			.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8))
		 .get("id")
		 .asLong();
	}

	private long createBook(String token, String title, String visibility, long tagId) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"title": "%s",
					"visibility": "%s",
					"tagIds": [%d]
					}
					"""
		  	.formatted(title, visibility, tagId)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return objectMapper
			.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8))
		 .get("id")
		 .asLong();
	}

	private String uniqueEmail() {
		return "tagprivacy-" + UUID.randomUUID() + "@example.com";
	}
}

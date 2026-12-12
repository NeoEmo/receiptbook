package hexletstd.mypet.receiptbook.api;

import hexletstd.mypet.receiptbook.service.AdminBootstrapService;
import jakarta.servlet.http.Cookie;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Интеграционные тесты Stage 4: админка, блокировки, logout-all и аудит.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AdminIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;
	@Autowired
	private AdminBootstrapService adminBootstrapService;

	/**
	 * Проверяет список пользователей и смену роли.
	 */
	@Test
	void adminCanListUsersAndChangeRole() throws Exception {
		String adminEmail = uniqueEmail();
		adminBootstrapService.createIfMissing(adminEmail, PASSWORD);
		String adminToken = login(adminEmail);
		long adminId = read(mockMvc
			.perform(MockMvcRequestBuilders.get("/api/users/me").header("Authorization", "Bearer " + adminToken))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		)
			.get("id")
		 .asLong();
		long userId = register(uniqueEmail());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/admin/users")
		  .header("Authorization", "Bearer " + adminToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").isNotEmpty());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/admin/users/{id}/role", userId)
		  .header("Authorization", "Bearer " + adminToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"role\":\"ADMIN\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.role").value("ADMIN"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/admin/users/{id}/role", adminId)
		  .header("Authorization", "Bearer " + adminToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"role\":\"USER\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());
	}

	/**
	 * Проверяет блокировку, запрет входа и разблокировку.
	 */
	@Test
	void blockedUserCannotLoginAndUnblockWorks() throws Exception {
		String adminEmail = uniqueEmail();
		adminBootstrapService.createIfMissing(adminEmail, PASSWORD);
		String adminToken = login(adminEmail);
		String userEmail = uniqueEmail();
		long userId = register(userEmail);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/admin/users/{id}/block", userId)
		  .header("Authorization", "Bearer " + adminToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"reason": "Спам",
					"until": "2030-01-01T00:00:00Z"
					}
					""")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.enabled").value(false))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.blockReason").value("Спам"));

		mockMvc.perform(loginRequest(userEmail)).andExpect(MockMvcResultMatchers.status().isUnauthorized());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/admin/users/{id}/unblock", userId)
		  .header("Authorization", "Bearer " + adminToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.enabled").value(true));

		mockMvc.perform(loginRequest(userEmail)).andExpect(MockMvcResultMatchers.status().isOk());
	}

	/**
	 * Проверяет CRUD категорий и конфликт при удалении используемой категории.
	 */
	@Test
	void categoryCrudAndUsedCategoryConflict() throws Exception {
		String adminEmail = uniqueEmail();
		adminBootstrapService.createIfMissing(adminEmail, PASSWORD);
		String adminToken = login(adminEmail);

		MvcResult created = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/admin/categories")
		  .header("Authorization", "Bearer " + adminToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"name\":\"Новая категория\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		long categoryId = read(created).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/admin/categories")
		  .header("Authorization", "Bearer " + adminToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"name\":\"Новая категория\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isConflict());

		long tagId = createTag(adminToken, "Категории");
		long bookId = createBook(adminToken, "Книга", "PUBLIC", tagId);
		createRecipe(adminToken, bookId, categoryId);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/admin/categories/{id}", categoryId)
		  .header("Authorization", "Bearer " + adminToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isConflict());
	}

	/**
	 * Проверяет logout-all и отзыв refresh-токена.
	 */
	@Test
	void logoutAllRevokesRefreshToken() throws Exception {
		String email = uniqueEmail();
		register(email);
		MvcResult login =
				mockMvc.perform(loginRequest(email)).andExpect(MockMvcResultMatchers.status().isOk()).andReturn();
		String token = read(login).get("token").asText();
		Cookie refreshCookie = login.getResponse().getCookie("refresh_token");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/logout-all")
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders.post("/api/auth/refresh").cookie(refreshCookie))
		 .andExpect(MockMvcResultMatchers.status().isUnauthorized());
	}

	/**
	 * Проверяет сброс пароля админом.
	 */
	@Test
	void adminCanResetPassword() throws Exception {
		String adminEmail = uniqueEmail();
		adminBootstrapService.createIfMissing(adminEmail, PASSWORD);
		String adminToken = login(adminEmail);
		String userEmail = uniqueEmail();
		long userId = register(userEmail);

		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/admin/users/{id}/reset-password", userId)
		  .header("Authorization", "Bearer " + adminToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.temporaryPassword").isNotEmpty())
		 .andReturn();

		String temporaryPassword = read(result).get("temporaryPassword").asText();
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/login")
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"email\":\"" + userEmail + "\",\"password\":\"" + temporaryPassword + "\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());
	}

	/**
	 * Проверяет, что аудит авторства попадает в DTO.
	 */
	@Test
	void auditFieldsAreExposed() throws Exception {
		String email = uniqueEmail();
		long userId = register(email);
		String token = login(email);
		long tagId = createTag(token, "Аудит");
		long bookId = createBook(token, "Аудит-книга", "PUBLIC", tagId);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.createdById").value(userId))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.createdByName").isNotEmpty());
	}

	private MockHttpServletRequestBuilder loginRequest(String email) {
		return MockMvcRequestBuilders
			.post("/api/auth/login")
		 .contentType(MediaType.APPLICATION_JSON)
		 .content("""
					{
					"email": "%s",
					"password": "%s"
					}
					"""
		 	.formatted(email, PASSWORD)
		 );
	}

	private String login(String email) throws Exception {
		MvcResult result =
				mockMvc.perform(loginRequest(email)).andExpect(MockMvcResultMatchers.status().isOk()).andReturn();
		return read(result).get("token").asText();
	}

	private long register(String email) throws Exception {
		MvcResult result = mockMvc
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
		return read(result).get("id").asLong();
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
		return read(result).get("id").asLong();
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
		return read(result).get("id").asLong();
	}

	private long createRecipe(String token, long bookId, long categoryId) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"title": "Рецепт",
					"time": 30,
					"bookId": %d,
					"categoryId": %d
					}
					"""
		  	.formatted(bookId, categoryId)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return read(result).get("id").asLong();
	}

	private String uniqueEmail() {
		return "admin-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

package hexletstd.mypet.receiptbook.api;

import java.nio.charset.StandardCharsets;
import java.util.List;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Интеграционные тесты Stage 6.5: SPA-fallback, payload предложений,
 * свои отзывы, ингредиенты, уведомления и шрифты.
 */
@SpringBootTest(properties = "app.mail.mailpit.enabled=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Stage65IntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void spaFallbackRoutesForwardToIndex() throws Exception {
		for (String route :
				List.of("/verify-email", "/favorites", "/notifications", "/settings", "/proposals/1", "/admin/users")) {
			mockMvc
				.perform(MockMvcRequestBuilders.get(route))
			 .andExpect(MockMvcResultMatchers.status().isOk())
			 .andExpect(MockMvcResultMatchers.forwardedUrl("/index.html"));
		}
	}

	@Test
	void publicConfigHidesMailpitWhenVerificationDisabled() throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/config/public"))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.mailpitUrl").doesNotExist());
	}

	@Test
	void proposalPayloadOmitsAbsentFields() throws Exception {
		String ownerEmail = uniqueEmail();
		String proposerEmail = uniqueEmail();
		register(ownerEmail);
		register(proposerEmail);
		String ownerToken = login(ownerEmail);
		String proposerToken = login(proposerEmail);
		long tagId = createTag(ownerToken, "Payload");
		long bookId = createBook(ownerToken, "Книга payload", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Рецепт payload");
		long proposalId = createProposal(proposerToken, recipeId, "Новое название");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/proposals/{id}", proposalId)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.payload.title").value("Новое название"))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.payload.description").doesNotExist())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.payload.time").doesNotExist());
	}

	@Test
	void myReviewEndpointsReturnOwnReview() throws Exception {
		String ownerEmail = uniqueEmail();
		String reviewerEmail = uniqueEmail();
		register(ownerEmail);
		register(reviewerEmail);
		String ownerToken = login(ownerEmail);
		String reviewerToken = login(reviewerEmail);
		long tagId = createTag(ownerToken, "Мои отзывы");
		long bookId = createBook(ownerToken, "Книга отзывов", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Рецепт отзывов");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}/reviews/mine", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/reviews", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":4.5}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes/{id}/reviews", recipeId)
		  .header("Authorization", "Bearer " + reviewerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":3.5}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}/reviews/mine", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(4.5));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipes/{id}/reviews/mine", recipeId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(3.5));
	}

	@Test
	void ingredientByIdIsPublic() throws Exception {
		String email = uniqueEmail();
		register(email);
		String token = login(email);
		long ingredientId = createIngredient(token, "Ингредиент " + UUID.randomUUID());

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/ingredients/{id}", ingredientId))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.id").value(ingredientId));

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/ingredients/{id}", 999999L))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());
	}

	@Test
	void notificationsHaveTarget() throws Exception {
		String ownerEmail = uniqueEmail();
		String proposerEmail = uniqueEmail();
		register(ownerEmail);
		register(proposerEmail);
		String ownerToken = login(ownerEmail);
		String proposerToken = login(proposerEmail);
		long tagId = createTag(ownerToken, "Target");
		long bookId = createBook(ownerToken, "Книга target", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Рецепт target");
		long proposalId = createProposal(proposerToken, recipeId, "Новое имя");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/notifications")
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].targetType").value("PROPOSAL"))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].targetId").value(proposalId));
	}

	@Test
	void fontFamilyIsStoredAndPatched() throws Exception {
		String email = uniqueEmail();
		register(email);
		String token = login(email);

		MvcResult createdBook = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Книга со шрифтом\",\"fontFamily\":\"LITERATA\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("LITERATA"))
		 .andReturn();
		long bookId = read(createdBook).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"fontFamily\":\"JETBRAINS_MONO\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("JETBRAINS_MONO"));

		MvcResult createdRecipe = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(
				  "{\"title\":\"Рецепт со шрифтом\",\"time\":10,\"bookId\":" + bookId + ",\"fontFamily\":\"LITERATA\"}"
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("LITERATA"))
		 .andReturn();
		long recipeId = read(createdRecipe).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/recipes/{id}", recipeId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"fontFamily\":\"DEFAULT\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("DEFAULT"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Книга по умолчанию\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("DEFAULT"));
	}

	private long createProposal(String token, long recipeId, String title) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes/{id}/proposals", recipeId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"payload\":{\"title\":\"" + title + "\"}}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return read(result).get("id").asLong();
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
		return read(result).get("token").asText();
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

	private long createIngredient(String token, String name) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/ingredients")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"name\":\"" + name + "\"}")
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

	private long createRecipe(String token, long bookId, String title) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"title": "%s",
					"time": 30,
					"bookId": %d
					}
					"""
		  	.formatted(title, bookId)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return read(result).get("id").asLong();
	}

	private String uniqueEmail() {
		return "stage65-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

package hexletstd.mypet.receiptbook.api;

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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Интеграционные тесты Stage 5: отзывы, избранное, комментарии, уведомления и поиск.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Stage5IntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;

	/**
	 * Проверяет отзывы книг: запрет на свой отзыв, агрегаты, дубликаты и удаление.
	 */
	@Test
	void bookReviewsUpdateRatingAndReviewCount() throws Exception {
		String ownerEmail = uniqueEmail();
		String reviewerEmail = uniqueEmail();
		register(ownerEmail);
		register(reviewerEmail);
		String ownerToken = login(ownerEmail);
		String reviewerToken = login(reviewerEmail);
		long tagId = createTag(ownerToken, "Отзывы книг");
		long bookId = createBook(ownerToken, "Книга с отзывами", "PUBLIC", tagId);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/reviews", bookId)
		  .header("Authorization", "Bearer " + ownerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":5.0}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());

		MvcResult created = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/reviews", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":4.5,\"text\":\"Отличная книга\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(4.5))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.authorName").isNotEmpty())
		 .andReturn();
		long reviewId = read(created).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/reviews", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":3.0}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isConflict());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(4.5))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.reviewCount").value(1));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}/reviews", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].text").value("Отличная книга"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/book-reviews/{id}", reviewId)
		  .header("Authorization", "Bearer " + reviewerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":2.5}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(2.5));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/book-reviews/{id}", reviewId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(0.0))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.reviewCount").value(0));
	}

	/**
	 * Проверяет отзывы рецептов и запрет автору оценивать собственный рецепт.
	 */
	@Test
	void recipeReviewsAreSupported() throws Exception {
		String ownerEmail = uniqueEmail();
		String reviewerEmail = uniqueEmail();
		register(ownerEmail);
		register(reviewerEmail);
		String ownerToken = login(ownerEmail);
		String reviewerToken = login(reviewerEmail);
		long tagId = createTag(ownerToken, "Отзывы рецептов");
		long bookId = createBook(ownerToken, "Книга рецептов", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Рецепт с отзывом");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes/{id}/reviews", recipeId)
		  .header("Authorization", "Bearer " + ownerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":5.0}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes/{id}/reviews", recipeId)
		  .header("Authorization", "Bearer " + reviewerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"rating\":0.5,\"text\":\"Можно лучше\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipes/{id}", recipeId)
		  .header("Authorization", "Bearer " + reviewerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.rating").value(0.5))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.reviewCount").value(1));
	}

	/**
	 * Проверяет избранное и фильтр {@code favorite=true}.
	 */
	@Test
	void favoritesFilterBooksAndRecipes() throws Exception {
		String ownerEmail = uniqueEmail();
		String readerEmail = uniqueEmail();
		register(ownerEmail);
		register(readerEmail);
		String ownerToken = login(ownerEmail);
		String readerToken = login(readerEmail);
		long tagId = createTag(ownerToken, "Избранное");
		long bookId = createBook(ownerToken, "Избранная книга", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Избранный рецепт");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/favorite", bookId)
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes/{id}/favorite", recipeId)
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("favorite", "true")
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].id").value(bookId))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].favorite").value(true));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipes")
		  .param("favorite", "true")
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].id").value(recipeId))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].favorite").value(true));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/books/{id}/favorite", bookId)
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("favorite", "true")
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(0));
	}

	/**
	 * Проверяет комментарии к предложению и ответы на них.
	 */
	@Test
	void proposalCommentsSupportReplies() throws Exception {
		String ownerEmail = uniqueEmail();
		String proposerEmail = uniqueEmail();
		register(ownerEmail);
		register(proposerEmail);
		String ownerToken = login(ownerEmail);
		String proposerToken = login(proposerEmail);
		long tagId = createTag(ownerToken, "Комментарии");
		long bookId = createBook(ownerToken, "Публичная книга", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Рецепт для обсуждения");
		long proposalId = createProposal(proposerToken, recipeId, "Новое название");

		MvcResult ownerComment = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/proposals/{id}/comments", proposalId)
		  .header("Authorization", "Bearer " + ownerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"text\":\"Почему меняем название?\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		long ownerCommentId = read(ownerComment).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/proposals/{id}/comments", proposalId)
		  .header("Authorization", "Bearer " + proposerToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"text": "Так точнее",
					"replyToCommentId": %d
					}
					"""
		  	.formatted(ownerCommentId)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.replyToCommentId").value(ownerCommentId))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.replyToAuthorName").isNotEmpty())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.replyToTextPreview").value("Почему меняем название?"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/proposals/{id}/comments", proposalId)
		  .header("Authorization", "Bearer " + proposerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(2));
	}

	/**
	 * Проверяет уведомления о предложениях, решениях и добавлении со-автора.
	 */
	@Test
	void notificationsCoverProposalAndCollaboratorEvents() throws Exception {
		String ownerEmail = uniqueEmail();
		String proposerEmail = uniqueEmail();
		String collaboratorEmail = uniqueEmail();
		register(ownerEmail);
		register(proposerEmail);
		register(collaboratorEmail);
		String ownerToken = login(ownerEmail);
		String proposerToken = login(proposerEmail);
		String collaboratorToken = login(collaboratorEmail);
		long tagId = createTag(ownerToken, "Уведомления");
		long bookId = createBook(ownerToken, "Книга уведомлений", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Рецепт уведомлений");

		long proposalId = createProposal(proposerToken, recipeId, "Обновлённое название");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/notifications/unread-count")
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.count").value(1));

		MvcResult ownerNotifications = mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/notifications")
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].type").value("PROPOSAL_CREATED"))
		 .andReturn();
		long notificationId = read(ownerNotifications).get("items").get(0).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/notifications/{id}/read", notificationId)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.readAt").isNotEmpty());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/proposals/{id}/accept", proposalId)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/notifications")
		  .header("Authorization", "Bearer " + proposerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].type").value("PROPOSAL_ACCEPTED"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/collaborators", bookId)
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

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/notifications")
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].type").value("COLLABORATOR_ADDED"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/notifications/read-all")
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/notifications/unread-count")
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.count").value(0));
	}

	/**
	 * Проверяет, что поиск требует все слова запроса.
	 */
	@Test
	void searchRequiresEveryWord() throws Exception {
		String ownerEmail = uniqueEmail();
		register(ownerEmail);
		String ownerToken = login(ownerEmail);
		String marker = "маркер" + UUID.randomUUID().toString().substring(0, 8);
		long tagId = createTag(ownerToken, "Поиск");
		createBook(ownerToken, "Яблочный пирог " + marker, "PUBLIC", tagId);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("q", "яблочный " + marker)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(1));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("q", "яблочный отсутствует" + marker)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(0));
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
		return "stage5-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

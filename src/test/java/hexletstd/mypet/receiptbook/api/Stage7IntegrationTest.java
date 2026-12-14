package hexletstd.mypet.receiptbook.api;

import hexletstd.mypet.receiptbook.service.RecipeDraftService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Интеграционные тесты Stage 7: временные рецепты со скриншотами,
 * срок жизни, уведомления и удаление просроченных черновиков.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Stage7IntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;
	@Autowired
	private RecipeDraftService recipeDraftService;
	@PersistenceContext
	private EntityManager entityManager;

	@Test
	void draftStoresAndDeletesScreenshots() throws Exception {
		String email = uniqueEmail();
		register(email);
		String token = login(email);

		long draftId = createDraft(token);
		upload(token, draftId, png("1.png"));
		upload(token, draftId, png("2.png"));
		JsonNode draft = read(upload(token, draftId, png("3.png")));

		Assertions.assertEquals(3, draft.get("screenshots").size());
		Assertions.assertEquals(1, draft.get("screenshots").get(0).get("sortOrder").asInt());
		Assertions.assertEquals(2, draft.get("screenshots").get(1).get("sortOrder").asInt());
		Assertions.assertEquals(3, draft.get("screenshots").get(2).get("sortOrder").asInt());
		Assertions.assertTrue(draft.get("screenshots").get(0).get("sizeBytes").asLong() > 0);

		LocalDateTime createdAt = LocalDateTime.parse(draft.get("createdAt").asText());
		LocalDateTime expiresAt = LocalDateTime.parse(draft.get("expiresAt").asText());
		Assertions.assertEquals(31, ChronoUnit.DAYS.between(createdAt, expiresAt));

		String firstUrl = draft.get("screenshots").get(0).get("url").asText();
		mockMvc.perform(MockMvcRequestBuilders.get(firstUrl)).andExpect(MockMvcResultMatchers.status().isOk());

		long firstScreenshotId = draft.get("screenshots").get(0).get("id").asLong();
		JsonNode afterDelete = read(mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/recipe-drafts/{id}/screenshots/{screenshotId}", draftId, firstScreenshotId)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		);

		Assertions.assertEquals(2, afterDelete.get("screenshots").size());
		Assertions.assertEquals(2, afterDelete.get("screenshots").get(0).get("sortOrder").asInt());
		mockMvc
			.perform(MockMvcRequestBuilders.get(firstUrl))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/recipe-drafts").header("Authorization", "Bearer " + token))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.total").value(1));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/recipe-drafts/{id}", draftId)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipe-drafts/{id}", draftId)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNotFound());
	}

	@Test
	void foreignDraftIsNotVisible() throws Exception {
		String ownerEmail = uniqueEmail();
		String otherEmail = uniqueEmail();
		register(ownerEmail);
		register(otherEmail);
		String ownerToken = login(ownerEmail);
		String otherToken = login(otherEmail);
		long draftId = createDraft(ownerToken);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipe-drafts/{id}", draftId)
		  .header("Authorization", "Bearer " + otherToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/recipe-drafts/{id}/screenshots", draftId)
		  .file(png("1.png"))
		  .header("Authorization", "Bearer " + otherToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/recipe-drafts/{id}", draftId)
		  .header("Authorization", "Bearer " + otherToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNotFound());
	}

	@Test
	void anonymousAccessIsRejected() throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders.post("/api/recipe-drafts"))
		 .andExpect(MockMvcResultMatchers.status().isUnauthorized());
	}

	@Test
	void draftDeepLinkIsServedBySpaFallback() throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders.get("/recipe-drafts/12"))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.forwardedUrl("/index.html"));
	}

	@Test
	void nonImageFileIsRejected() throws Exception {
		String email = uniqueEmail();
		register(email);
		String token = login(email);
		long draftId = createDraft(token);

		MockMultipartFile text =
				new MockMultipartFile("file", "recipe.txt", "text/plain", "рецепт".getBytes(StandardCharsets.UTF_8));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/recipe-drafts/{id}/screenshots", draftId)
		  .file(text)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());
	}

	@Test
	void expiringDraftIsNotifiedOnlyOnceUntilRead() throws Exception {
		String email = uniqueEmail();
		register(email);
		String token = login(email);
		long draftId = createDraft(token);
		upload(token, draftId, png("1.png"));
		backdate(draftId, 25);

		recipeDraftService.notifyExpiring();

		JsonNode notifications = read(mockMvc
			.perform(MockMvcRequestBuilders.get("/api/notifications").header("Authorization", "Bearer " + token))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		);

		Assertions.assertEquals(1, notifications.get("total").asLong());
		JsonNode notification = notifications.get("items").get(0);
		Assertions.assertEquals("DRAFT_EXPIRING", notification.get("type").asText());
		Assertions.assertEquals("RECIPE_DRAFT", notification.get("targetType").asText());
		Assertions.assertEquals(draftId, notification.get("targetId").asLong());
		Assertions.assertTrue(notification.get("payload").asText().contains("скриншотом"));

		recipeDraftService.notifyExpiring();

		JsonNode afterSecondRun = read(mockMvc
			.perform(MockMvcRequestBuilders.get("/api/notifications").header("Authorization", "Bearer " + token))
		 .andReturn()
		);
		Assertions.assertEquals(1, afterSecondRun.get("total").asLong());
	}

	@Test
	void expiredDraftAndFilesAreDeleted() throws Exception {
		String email = uniqueEmail();
		register(email);
		String token = login(email);
		long draftId = createDraft(token);
		JsonNode draft = read(upload(token, draftId, png("1.png")));
		String url = draft.get("screenshots").get(0).get("url").asText();
		backdate(draftId, 40);

		recipeDraftService.deleteExpired();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipe-drafts/{id}", draftId)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNotFound());
		mockMvc.perform(MockMvcRequestBuilders.get(url)).andExpect(MockMvcResultMatchers
			.status()
		 .isNotFound());
	}

	private void backdate(long draftId, int days) {
		entityManager
			.createQuery("UPDATE RecipeDraft d SET d.createdAt = :createdAt WHERE d.id = :id")
		 .setParameter("createdAt", LocalDateTime.now().minusDays(days))
		 .setParameter("id", draftId)
		 .executeUpdate();
		entityManager.flush();
		entityManager.clear();
	}

	private long createDraft(String token) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipe-drafts")
		  .header("Authorization", "Bearer " + token))
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return read(result).get("id").asLong();
	}

	private MvcResult upload(String token, long draftId, MockMultipartFile file) throws Exception {
		return mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/recipe-drafts/{id}/screenshots", draftId)
		  .file(file)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
	}

	private MockMultipartFile png(String name) throws IOException {
		BufferedImage image = new BufferedImage(20, 20, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream bytes = new ByteArrayOutputStream();
		ImageIO.write(image, "png", bytes);
		return new MockMultipartFile("file", name, "image/png", bytes.toByteArray());
	}

	private void register(String email) throws Exception {
		mockMvc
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
		 .andExpect(MockMvcResultMatchers.status().isCreated());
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

	private String uniqueEmail() {
		return "stage7-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

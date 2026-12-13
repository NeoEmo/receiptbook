package hexletstd.mypet.receiptbook.api;

import hexletstd.mypet.receiptbook.config.StorageProperties;
import jakarta.persistence.EntityManager;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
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
 * Интеграционные тесты Stage 6: иконки и личный экспорт/импорт.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Stage6IntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;
	@Autowired
	private EntityManager entityManager;
	@Autowired
	private StorageProperties storageProperties;

	@BeforeEach
	void cleanUploads() throws IOException {
		Path directory = Path.of(storageProperties.getUploadDir());
		if (!Files.exists(directory)) {
			return;
		}
		try (var files = Files.list(directory)) {
			for (Path file : files.toList()) {
				Files.deleteIfExists(file);
			}
		}
	}

	@Test
	void iconsAreStoredServedAndProtected() throws Exception {
		String ownerEmail = uniqueEmail();
		register(ownerEmail);
		String ownerToken = login(ownerEmail);
		long tagId = createTag(ownerToken, "Иконки");
		long publicBookId = createBook(ownerToken, "Публичная книга с иконкой", "PUBLIC", tagId);
		long privateBookId = createBook(ownerToken, "Приватная книга с иконкой", "PRIVATE", tagId);
		long recipeId = createRecipe(ownerToken, publicBookId, "Рецепт с иконкой");

		byte[] png = pngBytes();
		MvcResult uploaded = mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/books/{id}/icon", publicBookId)
		  .file(new MockMultipartFile("file", "icon.png", "image/png", png))
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		String publicIconUrl = read(uploaded).get("iconUrl").asText();
		Assertions.assertTrue(publicIconUrl.startsWith("/api/files/"));

		mockMvc
			.perform(MockMvcRequestBuilders.get(publicIconUrl))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.content().contentType("image/png"));

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books/{id}/icon", publicBookId))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.content().contentType("image/png"));

		MvcResult replaced = mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/books/{id}/icon", publicBookId)
		  .file(new MockMultipartFile("file", "icon.png", "image/png", png))
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		String replacedIconUrl = read(replaced).get("iconUrl").asText();
		Assertions.assertNotEquals(publicIconUrl, replacedIconUrl);
		mockMvc
			.perform(MockMvcRequestBuilders.get(publicIconUrl))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());
		publicIconUrl = replacedIconUrl;

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/books/{id}/icon", privateBookId)
		  .file(new MockMultipartFile("file", "icon.png", "image/png", png))
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books/{id}/icon", privateBookId))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/books/{id}/icon", publicBookId)
		  .file(new MockMultipartFile("file", "icon.txt", "text/plain", "not an image".getBytes()))
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());

		String readerEmail = uniqueEmail();
		register(readerEmail);
		String readerToken = login(readerEmail);
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/books/{id}/icon", publicBookId)
		  .file(new MockMultipartFile("file", "icon.png", "image/png", png))
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isForbidden());

		MvcResult recipeIcon = mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/recipes/{id}/icon", recipeId)
		  .file(new MockMultipartFile("file", "icon.png", "image/png", png))
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		String recipeIconUrl = read(recipeIcon).get("iconUrl").asText();
		Assertions.assertTrue(recipeIconUrl.startsWith("/api/files/"));

		mockMvc
			.perform(MockMvcRequestBuilders.get(recipeIconUrl))
		 .andExpect(MockMvcResultMatchers.status().isOk());

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/recipes/{id}/icon", recipeId))
		 .andExpect(MockMvcResultMatchers.status().isOk());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.delete("/api/books/{id}/icon", publicBookId)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.iconUrl").doesNotExist());

		mockMvc
			.perform(MockMvcRequestBuilders.get(publicIconUrl))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books/{id}/icon", publicBookId))
		 .andExpect(MockMvcResultMatchers.status().isNotFound());
	}

	@Test
	void exportAndImportTransfersPersonalData() throws Exception {
		String sourceEmail = uniqueEmail();
		String targetEmail = uniqueEmail();
		register(sourceEmail);
		register(targetEmail);
		String sourceToken = login(sourceEmail);
		String targetToken = login(targetEmail);
		long tagId = createTag(sourceToken, "Экспорт");
		long ingredientId = createIngredient(sourceToken, "Мука " + UUID.randomUUID());
		long bookId = createBook(sourceToken, "Книга для экспорта", "PRIVATE", tagId);
		long recipeId =
				createRecipeWithDetails(sourceToken, bookId, tagId, ingredientId, "Рецепт для экспорта");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/favorite", bookId)
		  .header("Authorization", "Bearer " + sourceToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes/{id}/favorite", recipeId)
		  .header("Authorization", "Bearer " + sourceToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isNoContent());

		entityManager.flush();
		entityManager.clear();

		MvcResult exported = mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/users/me/export")
		  .param("includeFavorites", "true")
		  .header("Authorization", "Bearer " + sourceToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.header().exists("Content-Disposition"))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.formatVersion").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.books.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.books[0].favorite").value(true))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.books[0].recipes.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.books[0].recipes[0].favorite").value(true))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.books[0].recipes[0].ingredients.length()").value(1))
		 .andReturn();

		String exportJson = exported.getResponse().getContentAsString(StandardCharsets.UTF_8);

		MvcResult importResult = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users/me/import")
		  .header("Authorization", "Bearer " + targetToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(exportJson)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		JsonNode importNode = read(importResult);
		Assertions.assertEquals(1, importNode.get("booksCreated").asInt());
		Assertions.assertEquals(1, importNode.get("recipesCreated").asInt());
		Assertions.assertEquals(2, importNode.get("favoritesAdded").asInt());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("q", "Книга для экспорта")
		  .header("Authorization", "Bearer " + targetToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].favorite").value(true));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipes")
		  .param("q", "Рецепт для экспорта")
		  .header("Authorization", "Bearer " + targetToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items.length()").value(1))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.items[0].favorite").value(true));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users/me/import")
		  .header("Authorization", "Bearer " + targetToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(exportJson)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.booksCreated").value(0))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.skipped").value(1));
	}

	@Test
	void exportIncludesFavoritesOfOtherUsers() throws Exception {
		String ownerEmail = uniqueEmail();
		String readerEmail = uniqueEmail();
		register(ownerEmail);
		register(readerEmail);
		String ownerToken = login(ownerEmail);
		String readerToken = login(readerEmail);
		long tagId = createTag(ownerToken, "Чужое избранное");
		long bookId = createBook(ownerToken, "Чужая публичная книга", "PUBLIC", tagId);
		long recipeId = createRecipe(ownerToken, bookId, "Чужой публичный рецепт");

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
		 	.get("/api/users/me/export")
		  .param("includeFavorites", "true")
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.books.length()").value(0))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.favorites.length()").value(2))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.anonymized").value(true))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.userEmail").doesNotExist())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.favorites[0].authorEmail").doesNotExist());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/users/me/export")
		  .param("includeFavorites", "true")
		  .param("anonymize", "false")
		  .header("Authorization", "Bearer " + readerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.anonymized").value(false))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.userEmail").value(readerEmail))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.favorites[0].authorEmail").value(ownerEmail));
	}

	@Test
	void exportPreservesTimestampsOnImport() throws Exception {
		String sourceEmail = uniqueEmail();
		String targetEmail = uniqueEmail();
		register(sourceEmail);
		register(targetEmail);
		String sourceToken = login(sourceEmail);
		String targetToken = login(targetEmail);
		long tagId = createTag(sourceToken, "Время");
		long bookId = createBook(sourceToken, "Книга времени", "PRIVATE", tagId);
		createRecipe(sourceToken, bookId, "Рецепт времени");

		entityManager.flush();
		entityManager.clear();

		MvcResult exported = mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/users/me/export")
		  .header("Authorization", "Bearer " + sourceToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		JsonNode export = read(exported);
		String bookCreatedAt = export.get("books").get(0).get("createdAt").asText();
		String recipeCreatedAt = export
			.get("books")
		 .get(0)
		 .get("recipes")
		 .get(0)
		 .get("createdAt")
		 .asText();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users/me/import")
		  .header("Authorization", "Bearer " + targetToken)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(exported.getResponse().getContentAsString(StandardCharsets.UTF_8))
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());

		entityManager.flush();
		entityManager.clear();

		MvcResult books = mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("q", "Книга времени")
		  .header("Authorization", "Bearer " + targetToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		Assertions.assertEquals(bookCreatedAt, read(books).get("items").get(0).get("createdAt").asText());

		MvcResult recipes = mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/recipes")
		  .param("q", "Рецепт времени")
		  .header("Authorization", "Bearer " + targetToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn();
		Assertions.assertEquals(recipeCreatedAt, read(recipes)
			.get("items")
		 .get(0)
		 .get("createdAt")
		 .asText());
	}

	private byte[] pngBytes() throws Exception {
		BufferedImage image = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		ImageIO.write(image, "png", output);
		return output.toByteArray();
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

	private long createRecipeWithDetails(
			String token,
			long bookId,
			long tagId,
			long ingredientId,
			String title
	) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"title": "%s",
					"time": 30,
					"bookId": %d,
					"tagIds": [%d],
					"steps": [{"description": "Шаг"}],
					"ingredients": [{"ingredientId": %d, "amount": 1.0, "unit": "GRAM"}]
					}
					"""
		  	.formatted(title, bookId, tagId, ingredientId)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return read(result).get("id").asLong();
	}

	private String uniqueEmail() {
		return "stage6-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

package hexletstd.mypet.receiptbook.api;

import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.Assertions;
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
 * Интеграционные тесты каталога шрифтов: строковый {@code fontFamily} с whitelist,
 * нормализация, {@code 400} на неизвестный id, публичная конфигурация и импорт.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class FontCatalogIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void createStoresCatalogFontAndNormalizesCase() throws Exception {
		String token = login(uniqueEmail());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Книга с Lora\",\"fontFamily\":\"lora\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("LORA"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Книга без шрифта\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("DEFAULT"));
	}

	@Test
	void unknownFontIsRejectedWithFieldError() throws Exception {
		String token = login(uniqueEmail());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Книга с чужим шрифтом\",\"fontFamily\":\"COMIC_SANS\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fieldErrors.fontFamily").exists());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Книга с устаревшим шрифтом\",\"fontFamily\":\"SERIF\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fieldErrors.fontFamily").exists());
	}

	@Test
	void patchValidatesFontAndResetsToDefault() throws Exception {
		String token = login(uniqueEmail());
		long bookId = createBook(token, "Книга для patch", "LITERATA");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"fontFamily\":\"caveat\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("CAVEAT"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"fontFamily\":\"NOPE\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fieldErrors.fontFamily").exists());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"fontFamily\":null}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("DEFAULT"));
	}

	@Test
	void recipeFontFollowsCatalog() throws Exception {
		String token = login(uniqueEmail());
		long bookId = createBook(token, "Книга для рецепта", "DEFAULT");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(
				  "{\"title\":\"Рецепт с PT Serif\",\"time\":15,\"bookId\":" + bookId + ",\"fontFamily\":\"PT_SERIF\"}"
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fontFamily").value("PT_SERIF"));

		MvcResult created = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipes")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"Рецепт без шрифта\",\"time\":15,\"bookId\":" + bookId + "}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		long recipeId = read(created).get("id").asLong();

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.patch("/api/recipes/{id}", recipeId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"fontFamily\":\"WHATEVER\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.fieldErrors.fontFamily").exists());
	}

	@Test
	void publicConfigExposesFontFamilies() throws Exception {
		JsonNode config = read(mockMvc
			.perform(MockMvcRequestBuilders.get("/api/config/public"))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		);

		Assertions.assertTrue(config.get("fontFamilies").isArray());
		String families = config.get("fontFamilies").toString();
		Assertions.assertTrue(families.contains("\"DEFAULT\""));
		Assertions.assertTrue(families.contains("\"INTER\""));
		Assertions.assertTrue(families.contains("\"GOLOS_TEXT\""));
	}

	@Test
	void importFallsBackToDefaultForUnknownFont() throws Exception {
		String token = login(uniqueEmail());

		JsonNode result = read(mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/users/me/import")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content(
				  """
					{
					"books": [
					{
					"title": "Книга с чужим шрифтом",
					"fontFamily": "MYSTERY"
					}
					]
					}
					"""
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		);

		Assertions.assertEquals(1, result.get("booksCreated").asInt());
		Assertions.assertTrue(result.get("warnings").toString().contains("Unknown font family"));

		JsonNode books = read(mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books").header("Authorization", "Bearer " + token))
		 .andReturn()
		);
		Assertions.assertEquals("DEFAULT", books.get("items").get(0).get("fontFamily").asText());
	}

	private long createBook(String token, String title, String fontFamily) throws Exception {
		MvcResult result = mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books")
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"title\":\"" + title + "\",\"fontFamily\":\"" + fontFamily + "\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated())
		 .andReturn();
		return read(result).get("id").asLong();
	}

	private String login(String email) throws Exception {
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
		return "fonts-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

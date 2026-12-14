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
 * Интеграционные тесты фильтра «книги, где я со-автор» и признака {@code collaborator}
 * в {@code BookDTO}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class BookCollaboratorFilterIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void collaboratorFilterReturnsOnlyCollaboratorBooks() throws Exception {
		String ownerEmail = uniqueEmail();
		String collaboratorEmail = uniqueEmail();
		String strangerEmail = uniqueEmail();
		register(ownerEmail);
		register(collaboratorEmail);
		register(strangerEmail);
		String ownerToken = login(ownerEmail);
		String collaboratorToken = login(collaboratorEmail);
		String strangerToken = login(strangerEmail);
		long tagId = createTag(ownerToken, "Фильтр со-авторов");

		long privateBookId = createBook(ownerToken, "Приватная со-авторам", "PRIVATE", tagId);
		createBook(ownerToken, "Публичная автора", "PUBLIC", tagId);
		createBook(strangerToken, "Публичная постороннего", "PUBLIC", tagId);
		addCollaborator(ownerToken, privateBookId, collaboratorEmail, "[\"READ\"]");

		JsonNode collaboratorBooks = read(mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("collaborator", "true")
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		);

		Assertions.assertEquals(1, collaboratorBooks.get("total").asLong());
		JsonNode book = collaboratorBooks.get("items").get(0);
		Assertions.assertEquals(privateBookId, book.get("id").asLong());
		Assertions.assertTrue(book.get("collaborator").asBoolean());
		Assertions.assertFalse(book.get("canEdit").asBoolean());

		JsonNode allBooks = read(mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andReturn()
		);
		Assertions.assertEquals(3, allBooks.get("total").asLong());

		JsonNode ownerCollaboratorBooks = read(mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("collaborator", "true")
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andReturn()
		);
		Assertions.assertEquals(0, ownerCollaboratorBooks.get("total").asLong());
	}

	@Test
	void collaboratorFilterIsEmptyForGuest() throws Exception {
		String ownerEmail = uniqueEmail();
		register(ownerEmail);
		String ownerToken = login(ownerEmail);
		long tagId = createTag(ownerToken, "Гость и со-авторы");
		createBook(ownerToken, "Публичная книга", "PUBLIC", tagId);

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books").param("collaborator", "true"))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.total").value(0));
	}

	@Test
	void collaboratorFilterCombinesWithQuery() throws Exception {
		String ownerEmail = uniqueEmail();
		String collaboratorEmail = uniqueEmail();
		register(ownerEmail);
		register(collaboratorEmail);
		String ownerToken = login(ownerEmail);
		String collaboratorToken = login(collaboratorEmail);
		long tagId = createTag(ownerToken, "Поиск со-авторов");

		long firstBookId = createBook(ownerToken, "Синнабоны с корицей", "PRIVATE", tagId);
		long secondBookId = createBook(ownerToken, "Шоколадный пудинг", "PRIVATE", tagId);
		addCollaborator(ownerToken, firstBookId, collaboratorEmail, "[\"WRITE\"]");
		addCollaborator(ownerToken, secondBookId, collaboratorEmail, "[\"READ\"]");

		JsonNode found = read(mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books")
		  .param("collaborator", "true")
		  .param("q", "пудинг")
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andReturn()
		);

		Assertions.assertEquals(1, found.get("total").asLong());
		Assertions.assertEquals(secondBookId, found.get("items").get(0).get("id").asLong());
	}

	@Test
	void collaboratorFlagIsSetOnlyForCollaborators() throws Exception {
		String ownerEmail = uniqueEmail();
		String collaboratorEmail = uniqueEmail();
		String strangerEmail = uniqueEmail();
		register(ownerEmail);
		register(collaboratorEmail);
		register(strangerEmail);
		String ownerToken = login(ownerEmail);
		String collaboratorToken = login(collaboratorEmail);
		String strangerToken = login(strangerEmail);
		long tagId = createTag(ownerToken, "Признак со-автора");

		long bookId = createBook(ownerToken, "Книга с со-автором", "PUBLIC", tagId);
		addCollaborator(ownerToken, bookId, collaboratorEmail, "[\"WRITE\"]");

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + collaboratorToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.collaborator").value(true))
		 .andExpect(MockMvcResultMatchers.jsonPath("$.canEdit").value(true));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + ownerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.collaborator").value(false));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.get("/api/books/{id}", bookId)
		  .header("Authorization", "Bearer " + strangerToken)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.collaborator").value(false));

		mockMvc
			.perform(MockMvcRequestBuilders.get("/api/books/{id}", bookId))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.collaborator").value(false));
	}

	private void addCollaborator(String token, long bookId, String email, String permissions)
			throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/books/{id}/collaborators", bookId)
		  .header("Authorization", "Bearer " + token)
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("""
					{
					"email": "%s",
					"permissions": %s
					}
					"""
		  	.formatted(email, permissions)
		  )
		 )
		 .andExpect(MockMvcResultMatchers.status().isCreated());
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
		return "collab-filter-" + UUID.randomUUID() + "@example.com";
	}

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

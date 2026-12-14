package hexletstd.mypet.receiptbook.api;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import javax.imageio.ImageIO;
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
 * Интеграционные тесты лимитов временных рецептов: количество скриншотов
 * и количество активных черновиков.
 */
@SpringBootTest(properties = {"app.drafts.max-screenshots=2", "app.drafts.max-drafts=1"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class RecipeDraftLimitsIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void screenshotLimitIsEnforced() throws Exception {
		String token = login(registerUser());
		long draftId = createDraft(token);

		upload(token, draftId, png("1.png"));
		upload(token, draftId, png("2.png"));

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/recipe-drafts/{id}/screenshots", draftId)
		  .file(png("3.png"))
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());
	}

	@Test
	void draftLimitIsEnforced() throws Exception {
		String token = login(registerUser());
		createDraft(token);

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/recipe-drafts")
		  .header("Authorization", "Bearer " + token))
		 .andExpect(MockMvcResultMatchers.status().isBadRequest());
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

	private void upload(String token, long draftId, MockMultipartFile file) throws Exception {
		mockMvc
			.perform(MockMvcRequestBuilders
		 	.multipart("/api/recipe-drafts/{id}/screenshots", draftId)
		  .file(file)
		  .header("Authorization", "Bearer " + token)
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());
	}

	private MockMultipartFile png(String name) throws IOException {
		BufferedImage image = new BufferedImage(20, 20, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream bytes = new ByteArrayOutputStream();
		ImageIO.write(image, "png", bytes);
		return new MockMultipartFile("file", name, "image/png", bytes.toByteArray());
	}

	private String registerUser() throws Exception {
		String email = "stage7-limits-" + UUID.randomUUID() + "@example.com";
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
		return email;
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

	private JsonNode read(MvcResult result) throws Exception {
		return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
	}
}

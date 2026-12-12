package hexletstd.mypet.receiptbook.api;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.transaction.annotation.Transactional;

/**
 * Проверяет подтверждение email с мок-отправкой письма.
 */
@SpringBootTest(properties = "app.auth.email-verification-enabled=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EmailVerificationIntegrationTest {
	private static final String PASSWORD = "password123";
	@Autowired
	private MockMvc mockMvc;
	@MockitoBean
	private JavaMailSender mailSender;

	/**
	 * Пользователь не входит до подтверждения, затем входит после verify.
	 */
	@Test
	void emailMustBeVerifiedBeforeLogin() throws Exception {
		String email = uniqueEmail();
		Mockito.doNothing().when(mailSender).send(ArgumentMatchers.any(SimpleMailMessage.class));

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

		mockMvc.perform(loginRequest(email)).andExpect(MockMvcResultMatchers.status().isForbidden());

		ArgumentCaptor<SimpleMailMessage> message = ArgumentCaptor.forClass(SimpleMailMessage.class);
		Mockito.verify(mailSender).send(message.capture());
		String text = message.getValue().getText();
		String token = text.substring(text.indexOf("token=") + "token=".length());

		mockMvc
			.perform(MockMvcRequestBuilders
		 	.post("/api/auth/verify-email")
		  .contentType(MediaType.APPLICATION_JSON)
		  .content("{\"token\":\"" + token + "\"}")
		 )
		 .andExpect(MockMvcResultMatchers.status().isOk());

		mockMvc
			.perform(loginRequest(email))
		 .andExpect(MockMvcResultMatchers.status().isOk())
		 .andExpect(MockMvcResultMatchers.jsonPath("$.token").isNotEmpty());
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

	private String uniqueEmail() {
		return "verify-" + UUID.randomUUID() + "@example.com";
	}
}

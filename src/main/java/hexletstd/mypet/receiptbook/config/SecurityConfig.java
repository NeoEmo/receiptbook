package hexletstd.mypet.receiptbook.config;

import java.util.List;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
	private final JwtDecoder decoder;

	public SecurityConfig(@Qualifier("jwtDecoder") JwtDecoder decoder) {
		this.decoder = decoder;
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http
			.csrf(AbstractHttpConfigurer::disable)
		 .authorizeHttpRequests(auth -> auth
		 	.requestMatchers("/error", "/h2-console", "/h2-console/**")
		  .permitAll()
		  .requestMatchers("/actuator/health", "/actuator/health/**", "/actuator/info")
		  .permitAll()
		  .requestMatchers(
				  "/swagger-ui.html",
				  "/swagger-ui/**",
				  "/v3/api-docs/**",
				  "/swagger-resources/**",
				  "/webjars/**"
		  )
		  .permitAll()
		  .requestMatchers(
				  HttpMethod.GET,
				  "/",
				  "/index.html",
				  "/assets/**",
				  "/favicon.ico",
				  "/favicon.svg",
				  "/vite.svg",
				  "/books/**",
				  "/recipes/**",
				  "/tags/**",
				  "/login",
				  "/register",
				  "/profile",
				  "/verify-email",
				  "/favorites",
				  "/notifications",
				  "/settings",
				  "/proposals/**",
				  "/recipe-drafts/**",
				  "/admin/**"
		  )
		  .permitAll()
		  .requestMatchers(
				  HttpMethod.HEAD,
				  "/",
				  "/index.html",
				  "/assets/**",
				  "/favicon.ico",
				  "/favicon.svg",
				  "/vite.svg",
				  "/books/**",
				  "/recipes/**",
				  "/tags/**",
				  "/login",
				  "/register",
				  "/profile",
				  "/verify-email",
				  "/favorites",
				  "/notifications",
				  "/settings",
				  "/proposals/**",
				  "/recipe-drafts/**",
				  "/admin/**"
		  )
		  .permitAll()
		  .requestMatchers(
				  HttpMethod.POST,
				  "/api/users",
				  "/api/auth/login",
				  "/api/auth/google",
				  "/api/auth/verify-email",
				  "/api/auth/resend-verification",
				  "/api/auth/refresh",
				  "/api/auth/logout"
		  )
		  .permitAll()
		  .requestMatchers(HttpMethod.GET, "/api/auth/providers")
		  .permitAll()
		  .requestMatchers(HttpMethod.GET, "/api/config/public")
		  .permitAll()
		  .requestMatchers(HttpMethod.GET, "/api/books/*/collaborators")
		  .authenticated()
		  .requestMatchers(HttpMethod.GET, "/api/recipes/*/proposals")
		  .authenticated()
		  .requestMatchers(
				  HttpMethod.GET,
				  "/api/categories",
				  "/api/tags",
				  "/api/tags/**",
				  "/api/ingredients",
				  "/api/ingredients/**"
		  )
		  .permitAll()
		  .requestMatchers(
				  HttpMethod.HEAD,
				  "/api/categories",
				  "/api/tags",
				  "/api/tags/**",
				  "/api/ingredients",
				  "/api/ingredients/**"
		  )
		  .permitAll()
		  .requestMatchers(
				  HttpMethod.GET,
				  "/api/books",
				  "/api/books/**",
				  "/api/recipes",
				  "/api/recipes/**",
				  "/api/files/**"
		  )
		  .permitAll()
		  .requestMatchers(
				  HttpMethod.HEAD,
				  "/api/books",
				  "/api/books/**",
				  "/api/recipes",
				  "/api/recipes/**",
				  "/api/files/**"
		  )
		  .permitAll()
		  .anyRequest()
		  .authenticated())
		 .headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin))
		 .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
		 .oauth2ResourceServer(rs -> rs.jwt(jwt -> jwt
		 	.decoder(decoder)
		  .jwtAuthenticationConverter(jwtAuthenticationConverter())))
		 .cors(cors -> cors.configurationSource(corsConfigurationSource()));
		return http.build();
	}

	@Bean
	public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
		return config.getAuthenticationManager();
	}

	@Bean
	public JwtAuthenticationConverter jwtAuthenticationConverter() {
		var authorities = new JwtGrantedAuthoritiesConverter();
		authorities.setAuthoritiesClaimName("roles");
		authorities.setAuthorityPrefix("ROLE_");
		var converter = new JwtAuthenticationConverter();
		converter.setJwtGrantedAuthoritiesConverter(authorities);
		return converter;
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(List.of("*"));
		config.setExposedHeaders(List.of("Location"));
		config.setAllowCredentials(true);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}
}

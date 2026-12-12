package hexletstd.mypet.receiptbook.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import hexletstd.mypet.receiptbook.model.enums.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Email;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Сущность пользователя системы.
 * <p>
 * Пользователь является автором книг рецептов и самих рецептов. Для обмена данными
 * с клиентом используются DTO:
 * <ul>
 *   <li>{@code UserDTO} — безопасное представление пользователя в ответах;</li>
 *   <li>{@code UserCreateDTO} — регистрация нового пользователя;</li>
 *   <li>{@code UserPatchDTO} — частичное обновление профиля;</li>
 *   <li>{@code UserAuthDTO} — данные для входа (email и пароль);</li>
 *   <li>{@code TokenDTO} — ответ с JWT после успешного входа.</li>
 * </ul>
 * Пароль в ответах не передаётся.
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Table(name = "users", uniqueConstraints = {@UniqueConstraint(columnNames = "email")})
public class User extends SuperObject implements UserDetails {
	/**
	 * Полное имя пользователя.
	 */
	private String fullName;
	/**
	 * Адрес электронной почты; используется как логин.
	 */
	@Email private String email;
	/**
	 * Хеш пароля пользователя. В ответах API не передаётся.
	 */
	@JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
	private String passwordDigest;
	/**
	 * Роль пользователя в системе.
	 */
	@Enumerated(EnumType.STRING)
	private Role role = Role.USER;
	/**
	 * Признак подтверждения email.
	 */
	private boolean emailVerified;
	/**
	 * Момент блокировки; {@code null}, если пользователь не заблокирован.
	 */
	private Instant blockedAt;
	/**
	 * Момент автоматической разблокировки; {@code null} — бессрочно.
	 */
	private Instant blockedUntil;
	/**
	 * Причина блокировки.
	 */
	@Column(name = "block_reason", length = 500)
	private String blockReason;
	/**
	 * Идентификатор администратора, заблокировавшего пользователя.
	 */
	private Long blockedById;
	/**
	 * Дата и время создания пользователя.
	 */
	@CreatedDate
	private LocalDateTime createdAt;
	/**
	 * Дата и время последнего обновления пользователя.
	 */
	@LastModifiedDate
	private LocalDateTime updatedAt;

	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		Role currentRole = role == null ? Role.USER : role;
		return List.of(new SimpleGrantedAuthority("ROLE_" + currentRole.name()));
	}

	@Override
	public String getPassword() {
		return passwordDigest;
	}

	@Override
	public String getUsername() {
		return email;
	}

	@Override
	public boolean isAccountNonExpired() {
		return true;
	}

	@Override
	public boolean isAccountNonLocked() {
		return true;
	}

	@Override
	public boolean isCredentialsNonExpired() {
		return true;
	}

	@Override
	public boolean isEnabled() {
		return !isBlocked();
	}

	/**
	 * Проверяет, активна ли блокировка с учётом срока.
	 *
	 * @return {@code true}, если пользователь заблокирован
	 */
	public boolean isBlocked() {
		if (blockedAt == null) {
			return false;
		}
		return blockedUntil == null || blockedUntil.isAfter(Instant.now());
	}
}

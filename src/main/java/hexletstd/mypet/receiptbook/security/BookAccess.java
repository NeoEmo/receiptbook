package hexletstd.mypet.receiptbook.security;

import hexletstd.mypet.receiptbook.exceptions.ForbiddenException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.exceptions.UnauthorizedException;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.model.enums.BookPermission;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.Role;
import hexletstd.mypet.receiptbook.repository.BookCollaboratorRepository;
import java.util.Collection;
import java.util.EnumSet;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class BookAccess {
	private final BookCollaboratorRepository collaboratorRepository;

	public BookAccess(BookCollaboratorRepository collaboratorRepository) {
		this.collaboratorRepository = collaboratorRepository;
	}

	public boolean isAdmin(User user) {
		return user != null && user.getRole() == Role.ADMIN;
	}

	public boolean isOwner(Book book, User user) {
		return user != null
				&& user.getId() != null
				&& book.getAuthor() != null
				&& user.getId().equals(book.getAuthor().getId());
	}

	/**
	 * Возвращает итоговые права пользователя на книгу.
	 * <p>
	 * Владелец и админ получают все права; со-автор — сохранённый набор,
	 * где {@code WRITE}/{@code DELETE} неявно добавляют {@code READ}.
	 */
	public Set<BookPermission> permissions(Book book, User user) {
		if (isAdmin(user) || isOwner(book, user)) {
			return EnumSet.allOf(BookPermission.class);
		}
		if (user == null || user.getId() == null || book.getId() == null) {
			return Set.of();
		}
		return collaboratorRepository
			.findByBookIdAndUserId(book.getId(), user.getId())
		 .map(BookCollaborator::getPermissions)
		 .map(BookAccess::normalize)
		 .orElseGet(Set::of);
	}

	/**
	 * Проверяет, является ли пользователь со-автором книги.
	 * <p>
	 * Владелец и админ со-авторами не считаются: метод отвечает на вопрос
	 * «есть ли запись со-автора», а не «есть ли доступ».
	 *
	 * @param book книга
	 * @param user пользователь или {@code null} для гостя
	 * @return {@code true}, если пользователь в списке со-авторов книги
	 */
	public boolean isCollaborator(Book book, User user) {
		if (user == null || user.getId() == null || book == null || book.getId() == null) {
			return false;
		}
		if (isAdmin(user) || isOwner(book, user)) {
			return false;
		}
		return collaboratorRepository.findByBookIdAndUserId(book.getId(), user.getId()).isPresent();
	}

	public static Set<BookPermission> normalize(Collection<BookPermission> permissions) {
		EnumSet<BookPermission> normalized = EnumSet.noneOf(BookPermission.class);
		if (permissions != null) {
			normalized.addAll(permissions);
		}
		if (normalized.contains(BookPermission.WRITE) || normalized.contains(BookPermission.DELETE)) {
			normalized.add(BookPermission.READ);
		}
		return normalized;
	}

	public boolean canRead(Book book, User user) {
		if (book.getVisibility() == BookVisibility.PUBLIC) {
			return true;
		}
		return !permissions(book, user).isEmpty();
	}

	public void checkRead(Book book, User user) {
		if (!canRead(book, user)) {
			throw new ResourceNotFoundException("Book with id " + book.getId() + " not found");
		}
	}

	public boolean canWrite(Book book, User user) {
		return permissions(book, user).contains(BookPermission.WRITE);
	}

	public void checkWrite(Book book, User user) {
		checkRead(book, user);
		if (!canWrite(book, user)) {
			throw new ForbiddenException("You don't have permission to modify this book");
		}
	}

	public boolean canDelete(Book book, User user) {
		return permissions(book, user).contains(BookPermission.DELETE);
	}

	public void checkDelete(Book book, User user) {
		checkRead(book, user);
		if (!canDelete(book, user)) {
			throw new ForbiddenException("You don't have permission to delete this book");
		}
	}

	public boolean canManageCollaborators(Book book, User user) {
		return isOwner(book, user) || isAdmin(user);
	}

	public void checkManageCollaborators(Book book, User user) {
		checkRead(book, user);
		if (!canManageCollaborators(book, user)) {
			throw new ForbiddenException("Only the book owner can manage collaborators");
		}
	}

	public User requireUser(User user) {
		if (user == null) {
			throw new UnauthorizedException("Authentication required");
		}
		return user;
	}
}

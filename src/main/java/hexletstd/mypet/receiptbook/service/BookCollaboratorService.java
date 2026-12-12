package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.book.BookCollaboratorCreateDTO;
import hexletstd.mypet.receiptbook.dto.book.BookCollaboratorDTO;
import hexletstd.mypet.receiptbook.dto.book.BookCollaboratorPatchDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.BookCollaborator;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.repository.BookCollaboratorRepository;
import hexletstd.mypet.receiptbook.repository.BookRepository;
import hexletstd.mypet.receiptbook.repository.UserRepository;
import hexletstd.mypet.receiptbook.security.BookAccess;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Управление со-авторами книги.
 */
@Service
@Transactional(readOnly = true)
public class BookCollaboratorService {
	private final BookCollaboratorRepository collaboratorRepository;
	private final BookRepository bookRepository;
	private final UserRepository userRepository;
	private final BookAccess bookAccess;
	private final NotificationService notificationService;

	public BookCollaboratorService(
			BookCollaboratorRepository collaboratorRepository,
			BookRepository bookRepository,
			UserRepository userRepository,
			BookAccess bookAccess,
			NotificationService notificationService
	) {
		this.collaboratorRepository = collaboratorRepository;
		this.bookRepository = bookRepository;
		this.userRepository = userRepository;
		this.bookAccess = bookAccess;
		this.notificationService = notificationService;
	}

	/**
	 * Возвращает со-авторов книги.
	 *
	 * @param bookId идентификатор книги
	 * @param currentUser текущий пользователь
	 * @return список со-авторов
	 */
	public List<BookCollaboratorDTO> findAll(Long bookId, User currentUser) {
		Book book = findBook(bookId);
		bookAccess.checkManageCollaborators(book, currentUser);
		return collaboratorRepository
			.findByBookId(bookId)
		 .stream()
		 .sorted(Comparator.comparing(
				 collaborator -> collaborator.getUser().getFullName(),
				 Comparator.nullsLast(String::compareToIgnoreCase)
		 ))
		 .map(this::toDTO)
		 .toList();
	}

	/**
	 * Добавляет со-автора по email.
	 *
	 * @param bookId идентификатор книги
	 * @param dto данные со-автора
	 * @param currentUser текущий пользователь
	 * @return созданный со-автор
	 */
	@Transactional
	public BookCollaboratorDTO create(Long bookId, BookCollaboratorCreateDTO dto, User currentUser) {
		Book book = findBook(bookId);
		bookAccess.checkManageCollaborators(book, currentUser);

		String email = dto.getEmail().trim().toLowerCase(Locale.ROOT);
		User user = userRepository
			.findByEmailIgnoreCase(email)
		 .orElseThrow(() -> new ResourceNotFoundException("User with email \"" + email + "\" not found"));

		if (bookAccess.isOwner(book, user) || bookAccess.isAdmin(user)) {
			throw new BadRequestException("Book owner or administrator cannot be a collaborator");
		}
		if (collaboratorRepository.findByBookIdAndUserId(bookId, user.getId()).isPresent()) {
			throw new ResourceAlreadyExistsException("User is already a collaborator");
		}

		BookCollaborator collaborator = new BookCollaborator();
		collaborator.setBook(book);
		collaborator.setUser(user);
		collaborator.setPermissions(BookAccess.normalize(dto.getPermissions()));
		BookCollaborator saved = collaboratorRepository.save(collaborator);
		notificationService.collaboratorAdded(saved);
		return toDTO(saved);
	}

	/**
	 * Обновляет права со-автора.
	 *
	 * @param bookId идентификатор книги
	 * @param collaboratorId идентификатор со-автора
	 * @param dto новые права
	 * @param currentUser текущий пользователь
	 * @return обновлённый со-автор
	 */
	@Transactional
	public BookCollaboratorDTO update(
			Long bookId,
			Long collaboratorId,
			BookCollaboratorPatchDTO dto,
			User currentUser
	) {
		Book book = findBook(bookId);
		bookAccess.checkManageCollaborators(book, currentUser);
		BookCollaborator collaborator = findCollaborator(bookId, collaboratorId);
		collaborator.setPermissions(BookAccess.normalize(dto.getPermissions()));
		return toDTO(collaborator);
	}

	/**
	 * Удаляет со-автора.
	 *
	 * @param bookId идентификатор книги
	 * @param collaboratorId идентификатор со-автора
	 * @param currentUser текущий пользователь
	 */
	@Transactional
	public void delete(Long bookId, Long collaboratorId, User currentUser) {
		Book book = findBook(bookId);
		bookAccess.checkManageCollaborators(book, currentUser);
		collaboratorRepository.delete(findCollaborator(bookId, collaboratorId));
	}

	private Book findBook(Long id) {
		return bookRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Book with id " + id + " not found"));
	}

	private BookCollaborator findCollaborator(Long bookId, Long collaboratorId) {
		return collaboratorRepository
			.findById(collaboratorId)
		 .filter(collaborator -> collaborator.getBook().getId().equals(bookId))
		 .orElseThrow(() -> new ResourceNotFoundException(
				 "Collaborator with id " + collaboratorId + " not found"
		 ));
	}

	private BookCollaboratorDTO toDTO(BookCollaborator collaborator) {
		BookCollaboratorDTO dto = new BookCollaboratorDTO();
		dto.setId(collaborator.getId());
		dto.setUserId(collaborator.getUser().getId());
		dto.setFullName(collaborator.getUser().getFullName());
		dto.setEmail(collaborator.getUser().getEmail());
		dto.setPermissions(BookAccess.normalize(collaborator.getPermissions()));
		return dto;
	}
}

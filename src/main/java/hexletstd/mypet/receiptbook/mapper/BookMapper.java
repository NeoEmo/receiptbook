package hexletstd.mypet.receiptbook.mapper;

import hexletstd.mypet.receiptbook.dto.book.BookCreateDTO;
import hexletstd.mypet.receiptbook.dto.book.BookDTO;
import hexletstd.mypet.receiptbook.dto.book.BookPatchDTO;
import hexletstd.mypet.receiptbook.model.Book;
import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.enums.BookVisibility;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import hexletstd.mypet.receiptbook.repository.TagRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.ReportingPolicy;
import org.openapitools.jackson.nullable.JsonNullable;
import org.springframework.beans.factory.annotation.Autowired;

@Mapper(
		uses = {ReferenceMapper.class, JsonNullableMapper.class, TagMapper.class},
		componentModel = MappingConstants.ComponentModel.SPRING,
		unmappedTargetPolicy = ReportingPolicy.IGNORE,
		nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public abstract class BookMapper {
	@Autowired
	protected TagRepository tagRepository;

	@Mapping(target = "authorId", source = "author.id")
	@Mapping(target = "authorName", source = "author.fullName")
	@Mapping(target = "recipeCount", ignore = true)
	@Mapping(target = "forkedFromId", source = "forkedFrom.id")
	public abstract BookDTO toDTO(Book book);

	public BookDTO toDTO(Book book, long recipeCount) {
		BookDTO dto = toDTO(book);
		dto.setRecipeCount(recipeCount);
		return dto;
	}

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "author", ignore = true)
	@Mapping(target = "recipes", ignore = true)
	@Mapping(target = "iconUrl", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "updatedAt", ignore = true)
	@Mapping(target = "version", ignore = true)
	@Mapping(target = "visibility", source = "visibility", defaultValue = "PRIVATE")
	@Mapping(target = "tags", source = "tagIds", qualifiedByName = "idsToTags")
	public abstract Book toEntity(BookCreateDTO dto);

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "author", ignore = true)
	@Mapping(target = "recipes", ignore = true)
	@Mapping(target = "iconUrl", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "updatedAt", ignore = true)
	@Mapping(target = "version", ignore = true)
	@Mapping(target = "tags", source = "tagIds", qualifiedByName = "nullableIdsToTags")
	public abstract void update(BookPatchDTO dto, @MappingTarget Book book);

	@AfterMapping
	protected void defaultVisibility(@MappingTarget Book book) {
		if (book.getVisibility() == null) {
			book.setVisibility(BookVisibility.PRIVATE);
		}
		if (book.getFontFamily() == null) {
			book.setFontFamily(FontFamily.DEFAULT);
		}
	}

	@Named("idsToTags")
	protected List<Tag> idsToTags(Set<Long> ids) {
		if (ids == null || ids.isEmpty()) {
			return new ArrayList<>();
		}
		return new ArrayList<>(tagRepository.findAllById(ids));
	}

	@Named("nullableIdsToTags")
	protected List<Tag> nullableIdsToTags(JsonNullable<Set<Long>> ids) {
		if (ids == null || !ids.isPresent() || ids.get() == null) {
			return new ArrayList<>();
		}
		return idsToTags(ids.get());
	}
}

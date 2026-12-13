package hexletstd.mypet.receiptbook.mapper;

import hexletstd.mypet.receiptbook.dto.recipe.RecipeCreateDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeIngredientCreateDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipeIngredientDTO;
import hexletstd.mypet.receiptbook.dto.recipe.RecipePatchDTO;
import hexletstd.mypet.receiptbook.dto.recipe.StepCreateDTO;
import hexletstd.mypet.receiptbook.dto.recipe.StepDTO;
import hexletstd.mypet.receiptbook.model.Recipe;
import hexletstd.mypet.receiptbook.model.RecipeIngredient;
import hexletstd.mypet.receiptbook.model.Step;
import hexletstd.mypet.receiptbook.model.Tag;
import hexletstd.mypet.receiptbook.model.enums.Cuisine;
import hexletstd.mypet.receiptbook.model.enums.Difficulty;
import hexletstd.mypet.receiptbook.model.enums.FontFamily;
import hexletstd.mypet.receiptbook.repository.TagRepository;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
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
		uses = {ReferenceMapper.class, JsonNullableMapper.class, CategoryMapper.class, TagMapper.class},
		componentModel = MappingConstants.ComponentModel.SPRING,
		unmappedTargetPolicy = ReportingPolicy.IGNORE,
		nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public abstract class RecipeMapper {
	@Autowired
	protected TagRepository tagRepository;
	@Autowired
	protected StepMapper stepMapper;
	@Autowired
	protected RecipeIngredientMapper recipeIngredientMapper;

	@Mapping(target = "steps", source = "steps", qualifiedByName = "stepsToDTOList")
	@Mapping(target = "ingredients", source = "recipeIngredients", qualifiedByName = "ingredientsToDTOList")
	@Mapping(target = "bookId", source = "book.id")
	@Mapping(target = "bookTitle", source = "book.title")
	@Mapping(target = "authorId", source = "author.id")
	@Mapping(target = "authorName", source = "author.fullName")
	public abstract RecipeDTO toDTO(Recipe recipe);

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "author", ignore = true)
	@Mapping(target = "iconUrl", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "updatedAt", ignore = true)
	@Mapping(target = "version", ignore = true)
	@Mapping(target = "rating", ignore = true)
	@Mapping(target = "category", source = "categoryId")
	@Mapping(target = "tags", source = "tagIds", qualifiedByName = "idsToTags")
	@Mapping(target = "steps", source = "steps", qualifiedByName = "stepsToEntityList")
	@Mapping(
			target = "recipeIngredients",
			source = "ingredients",
			qualifiedByName = "ingredientsToEntityList"
	)
	public abstract Recipe toEntity(RecipeCreateDTO dto);

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "author", ignore = true)
	@Mapping(target = "book", ignore = true)
	@Mapping(target = "iconUrl", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "updatedAt", ignore = true)
	@Mapping(target = "version", ignore = true)
	@Mapping(target = "rating", ignore = true)
	@Mapping(target = "category", source = "categoryId")
	@Mapping(target = "tags", source = "tagIds", qualifiedByName = "nullableIdsToTags")
	@Mapping(target = "steps", ignore = true)
	@Mapping(target = "recipeIngredients", ignore = true)
	public abstract void update(RecipePatchDTO dto, @MappingTarget Recipe recipe);

	@AfterMapping
	protected void afterToEntity(RecipeCreateDTO dto, @MappingTarget Recipe recipe) {
		linkSteps(recipe);
		linkIngredients(recipe);
	}

	@AfterMapping
	protected void defaultEnums(@MappingTarget Recipe recipe) {
		if (recipe.getDifficulty() == null) {
			recipe.setDifficulty(Difficulty.UNKNOWN);
		}
		if (recipe.getCuisine() == null) {
			recipe.setCuisine(Cuisine.UNKNOWN);
		}
		if (recipe.getTags() == null) {
			recipe.setTags(new ArrayList<>());
		}
		if (recipe.getFontFamily() == null) {
			recipe.setFontFamily(FontFamily.DEFAULT);
		}
		if (recipe.getSteps() == null) {
			recipe.setSteps(new ArrayList<>());
		}
		if (recipe.getRecipeIngredients() == null) {
			recipe.setRecipeIngredients(new ArrayList<>());
		}
	}

	@AfterMapping
	protected void afterUpdate(RecipePatchDTO dto, @MappingTarget Recipe recipe) {
		if (dto.getSteps() != null && dto.getSteps().isPresent()) {
			if (recipe.getSteps() == null) {
				recipe.setSteps(new ArrayList<>());
			}
			recipe.getSteps().clear();
			List<Step> steps = stepMapper.toEntityList(dto.getSteps().orElse(List.of()));
			for (int i = 0; i < steps.size(); i++) {
				Step step = steps.get(i);
				step.setStepNumber(i + 1);
				step.setRecipe(recipe);
				recipe.getSteps().add(step);
			}
		}
		if (dto.getIngredients() != null && dto.getIngredients().isPresent()) {
			syncIngredients(recipe, dto.getIngredients().orElse(List.of()));
		}
	}

	private void syncIngredients(Recipe recipe, List<RecipeIngredientCreateDTO> ingredients) {
		if (recipe.getRecipeIngredients() == null) {
			recipe.setRecipeIngredients(new ArrayList<>());
		}

		Map<Long, RecipeIngredient> existing = new HashMap<>();
		for (RecipeIngredient ingredient : recipe.getRecipeIngredients()) {
			if (ingredient.getIngredient() != null) {
				existing.put(ingredient.getIngredient().getId(), ingredient);
			}
		}

		Set<Long> requested = new HashSet<>();
		for (RecipeIngredientCreateDTO dto : ingredients) {
			requested.add(dto.getIngredientId());
			RecipeIngredient ingredient = existing.get(dto.getIngredientId());
			if (ingredient == null) {
				ingredient = recipeIngredientMapper.toEntity(dto);
				ingredient.setRecipe(recipe);
				recipe.getRecipeIngredients().add(ingredient);
			} else {
				ingredient.setAmount(dto.getAmount());
				ingredient.setUnit(dto.getUnit());
			}
		}

		recipe.getRecipeIngredients().removeIf(ingredient -> {
			if (ingredient.getIngredient() == null) {
				return false;
			}
			return !requested.contains(ingredient.getIngredient().getId());
		});
	}

	@Named("stepsToDTOList")
	protected List<StepDTO> stepsToDTOList(List<Step> steps) {
		return stepMapper.toDTOList(steps);
	}

	@Named("stepsToEntityList")
	protected List<Step> stepsToEntityList(List<StepCreateDTO> steps) {
		return stepMapper.toEntityList(steps);
	}

	@Named("ingredientsToDTOList")
	protected List<RecipeIngredientDTO> ingredientsToDTOList(List<RecipeIngredient> ingredients) {
		return recipeIngredientMapper.toDTOList(ingredients);
	}

	@Named("ingredientsToEntityList")
	protected List<RecipeIngredient> ingredientsToEntityList(List<RecipeIngredientCreateDTO> ingredients) {
		return recipeIngredientMapper.toEntityList(ingredients);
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

	private void linkSteps(Recipe recipe) {
		if (recipe.getSteps() == null) {
			recipe.setSteps(new ArrayList<>());
		}
		for (int i = 0; i < recipe.getSteps().size(); i++) {
			Step step = recipe.getSteps().get(i);
			step.setStepNumber(i + 1);
			step.setRecipe(recipe);
		}
	}

	private void linkIngredients(Recipe recipe) {
		if (recipe.getRecipeIngredients() == null) {
			recipe.setRecipeIngredients(new ArrayList<>());
		}
		for (RecipeIngredient ingredient : recipe.getRecipeIngredients()) {
			ingredient.setRecipe(recipe);
		}
	}
}

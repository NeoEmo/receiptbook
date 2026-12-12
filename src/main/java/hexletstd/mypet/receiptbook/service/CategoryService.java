package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.category.CategoryCreateDTO;
import hexletstd.mypet.receiptbook.dto.category.CategoryDTO;
import hexletstd.mypet.receiptbook.dto.category.CategoryPatchDTO;
import hexletstd.mypet.receiptbook.exceptions.ConflictException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.CategoryMapper;
import hexletstd.mypet.receiptbook.model.Category;
import hexletstd.mypet.receiptbook.repository.CategoryRepository;
import hexletstd.mypet.receiptbook.repository.RecipeRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CategoryService {
	private final CategoryRepository categoryRepository;
	private final RecipeRepository recipeRepository;
	private final CategoryMapper categoryMapper;

	public CategoryService(
			CategoryRepository categoryRepository,
			RecipeRepository recipeRepository,
			CategoryMapper categoryMapper
	) {
		this.categoryRepository = categoryRepository;
		this.recipeRepository = recipeRepository;
		this.categoryMapper = categoryMapper;
	}

	public List<CategoryDTO> findAll() {
		return categoryMapper.toDTOList(categoryRepository.findAllByOrderByNameAsc());
	}

	@Transactional
	public CategoryDTO create(CategoryCreateDTO dto) {
		String name = normalize(dto.getName());
		if (categoryRepository.existsByNameIgnoreCase(name)) {
			throw new ResourceAlreadyExistsException("Category with name \"" + name + "\" already exists");
		}
		Category category = new Category();
		category.setName(name);
		return categoryMapper.toDTO(categoryRepository.save(category));
	}

	@Transactional
	public CategoryDTO update(Long id, CategoryPatchDTO dto) {
		Category category = findEntity(id);
		String name = normalize(dto.getName());
		categoryRepository
			.findByNameIgnoreCase(name)
		 .filter(existing -> !existing.getId().equals(id))
		 .ifPresent(existing -> {
			 throw new ResourceAlreadyExistsException("Category with name \"" + name + "\" already exists");
		 });
		category.setName(name);
		return categoryMapper.toDTO(category);
	}

	@Transactional
	public void delete(Long id) {
		Category category = findEntity(id);
		if (recipeRepository.existsByCategoryId(id)) {
			throw new ConflictException("Category is used by recipes");
		}
		categoryRepository.delete(category);
	}

	private Category findEntity(Long id) {
		return categoryRepository
			.findById(id)
		 .orElseThrow(() -> new ResourceNotFoundException("Category with id " + id + " not found"));
	}

	private String normalize(String name) {
		return name == null ? null : name.trim();
	}
}

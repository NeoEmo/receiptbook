package hexletstd.mypet.receiptbook.service;

import hexletstd.mypet.receiptbook.dto.ingredient.IngredientCreateDTO;
import hexletstd.mypet.receiptbook.dto.ingredient.IngredientDTO;
import hexletstd.mypet.receiptbook.exceptions.BadRequestException;
import hexletstd.mypet.receiptbook.exceptions.ResourceAlreadyExistsException;
import hexletstd.mypet.receiptbook.exceptions.ResourceNotFoundException;
import hexletstd.mypet.receiptbook.mapper.IngredientMapper;
import hexletstd.mypet.receiptbook.model.Ingredient;
import hexletstd.mypet.receiptbook.repository.IngredientRepository;
import hexletstd.mypet.receiptbook.util.LikePattern;
import hexletstd.mypet.receiptbook.util.SearchLimits;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class IngredientService {
	private final IngredientRepository ingredientRepository;
	private final IngredientMapper ingredientMapper;

	public IngredientService(IngredientRepository ingredientRepository, IngredientMapper ingredientMapper) {
		this.ingredientRepository = ingredientRepository;
		this.ingredientMapper = ingredientMapper;
	}

	public List<IngredientDTO> search(String q, int limit) {
		Pageable pageable = PageRequest.of(0, SearchLimits.clamp(limit), Sort.by(Sort.Direction.ASC, "name"));
		if (q == null || q.isBlank()) {
			return ingredientMapper.toDTOList(ingredientRepository.findAll(pageable).getContent());
		}
		return ingredientMapper.toDTOList(ingredientRepository.search(LikePattern.contains(q), pageable));
	}

	/**
	 * Возвращает ингредиент по идентификатору.
	 *
	 * @param id идентификатор
	 * @return DTO ингредиента
	 */
	public IngredientDTO findById(Long id) {
		return ingredientRepository
			.findById(id)
		 .map(ingredientMapper::toDTO)
		 .orElseThrow(() -> new ResourceNotFoundException("Ingredient with id " + id + " not found"));
	}

	@Transactional
	public IngredientDTO create(IngredientCreateDTO dto) {
		String name = dto.getName() == null ? null : dto.getName().trim();
		if (name == null || name.isBlank()) {
			throw new BadRequestException("Ingredient name must not be blank");
		}
		if (ingredientRepository.existsByNameIgnoreCase(name)) {
			throw new ResourceAlreadyExistsException("Ingredient with name \"" + name + "\" already exists");
		}

		Ingredient ingredient = ingredientMapper.toEntity(dto);
		ingredient.setName(name);
		return ingredientMapper.toDTO(ingredientRepository.save(ingredient));
	}
}

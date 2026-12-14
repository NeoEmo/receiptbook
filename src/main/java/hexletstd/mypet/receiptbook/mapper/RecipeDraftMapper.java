package hexletstd.mypet.receiptbook.mapper;

import hexletstd.mypet.receiptbook.dto.draft.RecipeDraftDTO;
import hexletstd.mypet.receiptbook.dto.draft.RecipeDraftScreenshotDTO;
import hexletstd.mypet.receiptbook.model.RecipeDraft;
import hexletstd.mypet.receiptbook.model.RecipeDraftScreenshot;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;
import org.mapstruct.ReportingPolicy;

/**
 * Маппер временных рецептов и их скриншотов.
 */
@Mapper(
		componentModel = MappingConstants.ComponentModel.SPRING,
		unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface RecipeDraftMapper {
	/**
	 * Преобразует черновик в DTO. Срок жизни подставляет сервис.
	 *
	 * @param draft черновик
	 * @return DTO черновика
	 */
	@Mapping(target = "expiresAt", ignore = true)
	RecipeDraftDTO toDTO(RecipeDraft draft);

	/**
	 * Преобразует скриншот в DTO.
	 *
	 * @param screenshot скриншот
	 * @return DTO скриншота
	 */
	RecipeDraftScreenshotDTO toScreenshotDTO(RecipeDraftScreenshot screenshot);
}

package hexletstd.mypet.receiptbook.dto.export;

import hexletstd.mypet.receiptbook.model.enums.Unit;
import lombok.Getter;
import lombok.Setter;

/**
 * Ингредиент рецепта в личном экспорте.
 */
@Getter
@Setter
public class ExportIngredientDTO {
	private String name;
	private double amount;
	private Unit unit;
}

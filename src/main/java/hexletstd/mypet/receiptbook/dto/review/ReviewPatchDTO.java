package hexletstd.mypet.receiptbook.dto.review;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.openapitools.jackson.nullable.JsonNullable;

@Getter
@Setter
public class ReviewPatchDTO {
	@DecimalMin("0.0") @DecimalMax("5.0") private JsonNullable<Double> rating;
	@Size(max = 2000) private JsonNullable<String> text;
}

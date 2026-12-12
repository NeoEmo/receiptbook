package hexletstd.mypet.receiptbook.dto.review;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReviewCreateDTO {
	@NotNull @DecimalMin("0.0") @DecimalMax("5.0") private Double rating;
	@Size(max = 2000) private String text;
}

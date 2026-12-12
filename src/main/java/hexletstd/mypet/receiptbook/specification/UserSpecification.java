package hexletstd.mypet.receiptbook.specification;

import hexletstd.mypet.receiptbook.dto.user.UserParamsDTO;
import hexletstd.mypet.receiptbook.model.User;
import hexletstd.mypet.receiptbook.util.LikePattern;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

/**
 * Фильтры админского списка пользователей.
 */
@Component
public class UserSpecification {
	/**
	 * Собирает фильтр по поисковой строке и роли.
	 *
	 * @param params параметры поиска
	 * @return спецификация
	 */
	public Specification<User> build(UserParamsDTO params) {
		return withQuery(params.getQ()).and(withRole(params));
	}

	private Specification<User> withQuery(String q) {
		return (root, query, cb) -> {
			if (q == null || q.isBlank()) {
				return cb.conjunction();
			}
			String pattern = LikePattern.contains(q);
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.like(cb.lower(root.get("email")), pattern, LikePattern.escapeChar()));
			predicates.add(cb.like(cb.lower(root.get("fullName")), pattern, LikePattern.escapeChar()));
			return cb.or(predicates.toArray(new Predicate[0]));
		};
	}

	private Specification<User> withRole(UserParamsDTO params) {
		return (root, query, cb) -> params.getRole() == null
				? cb.conjunction()
				: cb.equal(root.get("role"), params.getRole());
	}
}

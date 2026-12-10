package com.moneytracker.backend.specifications;

import com.moneytracker.backend.models.Credit;
import com.moneytracker.backend.models.CreditType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class CreditSpecification {

    private CreditSpecification() {
    }

    public static Specification<Credit> withFilters(
            Long userId,
            CreditType creditType,
            Long personId,
            Boolean settled
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("createdBy").get("id"), userId));

            if (creditType != null) {
                predicates.add(cb.equal(root.get("creditType"), creditType));
            }
            if (personId != null) {
                predicates.add(cb.equal(root.get("person").get("id"), personId));
            }
            if (settled != null) {
                predicates.add(cb.equal(root.get("settled"), settled));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}

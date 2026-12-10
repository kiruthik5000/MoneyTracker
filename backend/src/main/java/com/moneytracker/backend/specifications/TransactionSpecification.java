package com.moneytracker.backend.specifications;

import com.moneytracker.backend.models.Transaction;
import com.moneytracker.backend.models.TransactionType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public final class TransactionSpecification {

    private TransactionSpecification() {
    }

    public static Specification<Transaction> withFilters(
            Long userId,
            TransactionType transactionType,
            Instant startDate,
            Instant endDate,
            List<Long> expenseTypeIds,
            Long expenseGroupId,
            String search
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("createdBy").get("id"), userId));

            if (transactionType != null) {
                predicates.add(cb.equal(root.get("transactionType"), transactionType));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), endDate));
            }
            if (expenseTypeIds != null && !expenseTypeIds.isEmpty()) {
                predicates.add(root.get("expenseType").get("id").in(expenseTypeIds));
            }
            if (expenseGroupId != null) {
                predicates.add(cb.equal(root.get("expenseGroup").get("id"), expenseGroupId));
            }
            if (search != null && !search.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("name")), "%" + search.trim().toLowerCase() + "%"));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}

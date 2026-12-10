package com.moneytracker.backend.repositories;

import com.moneytracker.backend.models.Credit;
import com.moneytracker.backend.models.CreditType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CreditRepository extends JpaRepository<Credit, Long>, JpaSpecificationExecutor<Credit> {
    @Override
    @EntityGraph(attributePaths = {"person"})
    Page<Credit> findAll(Specification<Credit> spec, Pageable pageable);

    List<Credit> findByCreatedById(Long userId);
    List<Credit> findByCreatedByIdAndCreditType(Long userId, CreditType creditType);
    List<Credit> findByCreatedByIdAndPersonId(Long userId, Long personId);
    Optional<Credit> findByIdAndCreatedById(Long id, Long userId);

    @Query("""
            SELECT p.id, p.person, c.creditType, COALESCE(SUM(c.amount), 0)
            FROM Credit c
            JOIN c.person p
            WHERE c.createdBy.id = :userId
              AND c.settled = false
            GROUP BY p.id, p.person, c.creditType
            """)
    List<Object[]> getUnsettledCreditsByPerson(@Param("userId") Long userId);
}

package com.moneytracker.backend.repositories;

import com.moneytracker.backend.dto.analytics.GroupAnalyticsResponse;
import com.moneytracker.backend.dto.analytics.TagAnalyticsResponse;
import com.moneytracker.backend.models.Transaction;
import com.moneytracker.backend.models.TransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {
    @Override
    @EntityGraph(attributePaths = {"expenseType", "expenseGroup"})
    Page<Transaction> findAll(Specification<Transaction> spec, Pageable pageable);

    List<Transaction> findByCreatedById(Long userId);
    List<Transaction> findByCreatedByIdAndTransactionType(Long userId, TransactionType transactionType);
    Optional<Transaction> findByIdAndCreatedById(Long id, Long userId);

    @Query("""
            SELECT t.transactionType, COALESCE(SUM(t.amount), 0), COUNT(t)
            FROM Transaction t
            WHERE t.createdBy.id = :userId
              AND t.createdAt >= :startDate
              AND t.createdAt <= :endDate
            GROUP BY t.transactionType
            """)
    List<Object[]> getOverviewAggregates(
            @Param("userId") Long userId,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    @Query(value = """
            SELECT TO_CHAR(t.created_at AT TIME ZONE 'UTC', :dateFormat) AS period,
                   t.transaction_type,
                   COALESCE(SUM(t.amount), 0)
            FROM transaction t
            WHERE t.created_by = :userId
              AND t.created_at >= :startDate
              AND t.created_at <= :endDate
            GROUP BY period, t.transaction_type
            ORDER BY period ASC
            """, nativeQuery = true)
    List<Object[]> getCashflowAggregates(
            @Param("userId") Long userId,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate,
            @Param("dateFormat") String dateFormat
    );

    @Query("""
            SELECT new com.moneytracker.backend.dto.analytics.GroupAnalyticsResponse(
                g.id, g.groupName, g.colour, COALESCE(SUM(t.amount), 0), COUNT(t)
            )
            FROM Transaction t
            JOIN t.expenseGroup g
            WHERE t.createdBy.id = :userId
              AND t.createdAt >= :startDate
              AND t.createdAt <= :endDate
              AND (:transactionType IS NULL OR t.transactionType = :transactionType)
            GROUP BY g.id, g.groupName, g.colour
            ORDER BY COALESCE(SUM(t.amount), 0) DESC
            """)
    List<GroupAnalyticsResponse> getAnalyticsByGroup(
            @Param("userId") Long userId,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate,
            @Param("transactionType") TransactionType transactionType
    );

    @Query("""
            SELECT new com.moneytracker.backend.dto.analytics.TagAnalyticsResponse(
                et.id, et.tagName, COALESCE(SUM(t.amount), 0), COUNT(t)
            )
            FROM Transaction t
            JOIN t.expenseType et
            WHERE t.createdBy.id = :userId
              AND t.createdAt >= :startDate
              AND t.createdAt <= :endDate
              AND (:transactionType IS NULL OR t.transactionType = :transactionType)
            GROUP BY et.id, et.tagName
            ORDER BY COALESCE(SUM(t.amount), 0) DESC
            """)
    List<TagAnalyticsResponse> getAnalyticsByTag(
            @Param("userId") Long userId,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate,
            @Param("transactionType") TransactionType transactionType
    );
}

package com.moneytracker.backend.repositories;

import com.moneytracker.backend.models.ExpenseType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExpenseTypeRepository extends JpaRepository<ExpenseType, Long> {
    List<ExpenseType> findByCreatedById(Long userId);
    Optional<ExpenseType> findByIdAndCreatedById(Long id, Long userId);
}

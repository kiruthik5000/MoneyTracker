package com.moneytracker.backend.repositories;

import com.moneytracker.backend.models.ExpenseGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExpenseGroupRepository extends JpaRepository<ExpenseGroup, Long> {
    List<ExpenseGroup> findByCreatedById(Long userId);
    Optional<ExpenseGroup> findByIdAndCreatedById(Long id, Long userId);
}

package com.moneytracker.backend.dto;

import com.moneytracker.backend.models.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.time.Instant;

@Data
public class TransactionRequest {

    @NotBlank(message = "Transaction name is required")
    private String name;

    private String description;

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than zero")
    private Double amount;

    @NotNull(message = "Transaction type is required (INCOME or EXPENSE)")
    private TransactionType transactionType;

    @NotNull(message = "Expense type ID is required")
    private Long expenseTypeId;

    @NotNull(message = "Expense group ID is required")
    private Long expenseGroupId;

    private Instant createdAt;
}

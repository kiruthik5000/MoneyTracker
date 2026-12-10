package com.moneytracker.backend.dto;

import com.moneytracker.backend.models.TransactionType;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class TransactionResponse {
    private Long id;
    private String name;
    private String description;
    private Double amount;
    private TransactionType transactionType;
    private Long expenseTypeId;
    private String expenseTypeName;
    private Long expenseGroupId;
    private String expenseGroupName;
    private Instant createdAt;
    private Instant updatedAt;
}

package com.moneytracker.backend.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TransactionSummaryResponse {
    private Double totalIncome;
    private Double totalExpense;
    private Double netBalance;
}

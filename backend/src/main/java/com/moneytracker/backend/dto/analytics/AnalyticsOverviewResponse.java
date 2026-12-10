package com.moneytracker.backend.dto.analytics;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsOverviewResponse {
    private double totalIncome;
    private double totalExpense;
    private double netBalance;
    private double savingsRate;
    private double avgDailySpend;
    private long transactionCount;
}

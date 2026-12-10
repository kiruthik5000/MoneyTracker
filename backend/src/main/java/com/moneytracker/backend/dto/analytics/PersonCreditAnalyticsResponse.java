package com.moneytracker.backend.dto.analytics;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PersonCreditAnalyticsResponse {
    private Long personId;
    private String personName;
    private double totalToPay;
    private double totalToReceive;
    private double netBalance;
}

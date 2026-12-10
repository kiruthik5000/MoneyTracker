package com.moneytracker.backend.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CreditSummaryResponse {
    private Double totalOwedByYou;
    private Double totalOwedToYou;
    private Double netBalance;
}

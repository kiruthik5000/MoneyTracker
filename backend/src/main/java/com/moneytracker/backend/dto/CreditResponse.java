package com.moneytracker.backend.dto;

import com.moneytracker.backend.models.CreditType;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class CreditResponse {
    private Long id;
    private CreditType creditType;
    private Double amount;
    private String description;
    private boolean settled;
    private Long personId;
    private String personName;
    private Instant createdAt;
    private Instant updatedAt;
}

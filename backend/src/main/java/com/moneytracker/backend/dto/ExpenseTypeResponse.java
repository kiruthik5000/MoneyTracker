package com.moneytracker.backend.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class ExpenseTypeResponse {
    private Long id;
    private String tagName;
    private Instant createdAt;
    private Instant updatedAt;
}

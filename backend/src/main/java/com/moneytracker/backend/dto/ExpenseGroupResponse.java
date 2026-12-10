package com.moneytracker.backend.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class ExpenseGroupResponse {
    private Long id;
    private String groupName;
    private String colour;
    private Instant createdAt;
    private Instant updatedAt;
}

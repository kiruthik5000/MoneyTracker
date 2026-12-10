package com.moneytracker.backend.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class UserResponse {
    private Long id;
    private String name;
    private String email;
    private String defaultCurrency;
    private Instant createdAt;
    private Instant updatedAt;
}

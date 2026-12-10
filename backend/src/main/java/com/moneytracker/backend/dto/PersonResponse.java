package com.moneytracker.backend.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class PersonResponse {
    private Long id;
    private String person;
    private Instant createdAt;
    private Instant updatedAt;
}

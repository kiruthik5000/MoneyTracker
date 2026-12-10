package com.moneytracker.backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PersonRequest {
    @NotBlank(message = "Person name is required")
    private String person;
}

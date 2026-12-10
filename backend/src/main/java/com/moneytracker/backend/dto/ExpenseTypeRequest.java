package com.moneytracker.backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ExpenseTypeRequest {
    @NotBlank(message = "Tag name is required")
    private String tagName;
}

package com.moneytracker.backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ExpenseGroupRequest {
    @NotBlank(message = "Group name is required")
    private String groupName;
    private String colour;
}

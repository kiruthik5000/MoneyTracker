package com.moneytracker.backend.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.moneytracker.backend.models.CreditType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class CreditRequest {

    @NotNull(message = "Credit type is required (TOPAY = owed by you, TORECIVE = owed to you)")
    private CreditType creditType;

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than zero")
    private Double amount;

    private String description;

    @NotNull(message = "Person ID is required")
    private Long personId;

    @JsonAlias("settle")
    private Boolean settled;
}

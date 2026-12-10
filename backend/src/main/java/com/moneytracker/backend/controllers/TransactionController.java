package com.moneytracker.backend.controllers;

import com.moneytracker.backend.dto.PagedResponse;
import com.moneytracker.backend.dto.TransactionRequest;
import com.moneytracker.backend.dto.TransactionResponse;
import com.moneytracker.backend.dto.TransactionSummaryResponse;
import com.moneytracker.backend.models.TransactionType;
import com.moneytracker.backend.services.TransactionService;
import com.moneytracker.backend.utils.DateTimeUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
@Tag(name = "Transactions", description = "Manage income and expense transactions")
public class TransactionController {

    private final TransactionService transactionService;

    @PostMapping
    @Operation(summary = "Create a transaction")
    public ResponseEntity<TransactionResponse> create(@Valid @RequestBody TransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(transactionService.create(request));
    }

    @GetMapping
    @Operation(
            summary = "List transactions",
            description = "Server-side filtering, sorting, and pagination for transactions"
    )
    public ResponseEntity<PagedResponse<TransactionResponse>> getAll(
            @RequestParam(required = false) TransactionType transactionType,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) List<Long> expenseTypeIds,
            @RequestParam(required = false) Long expenseGroupId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(transactionService.getAll(
                transactionType,
                DateTimeUtils.parseInstant(startDate, false),
                DateTimeUtils.parseInstant(endDate, true),
                expenseTypeIds,
                expenseGroupId,
                search,
                sortBy,
                sortDir,
                page,
                size
        ));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a transaction by ID")
    public ResponseEntity<TransactionResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getById(id));
    }

    @PutMapping("/{id}")



    @Operation(summary = "Update a transaction")
    public ResponseEntity<TransactionResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody TransactionRequest request
    ) {
        return ResponseEntity.ok(transactionService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a transaction")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        transactionService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/summary")
    @Operation(summary = "Get income, expense, and net balance summary")
    public ResponseEntity<TransactionSummaryResponse> getSummary() {
        return ResponseEntity.ok(transactionService.getSummary());
    }
}

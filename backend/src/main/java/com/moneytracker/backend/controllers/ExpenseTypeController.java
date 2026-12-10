package com.moneytracker.backend.controllers;

import com.moneytracker.backend.dto.ExpenseTypeRequest;
import com.moneytracker.backend.dto.ExpenseTypeResponse;
import com.moneytracker.backend.services.ExpenseTypeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expense-types")
@RequiredArgsConstructor
@Tag(name = "Expense Types", description = "Manage expense tags/types")
public class ExpenseTypeController {

    private final ExpenseTypeService expenseTypeService;

    @PostMapping
    @Operation(summary = "Create an expense type")
    public ResponseEntity<ExpenseTypeResponse> create(@Valid @RequestBody ExpenseTypeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(expenseTypeService.create(request));
    }

    @GetMapping
    @Operation(summary = "List all expense types for the current user")
    public ResponseEntity<List<ExpenseTypeResponse>> getAll() {
        return ResponseEntity.ok(expenseTypeService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an expense type by ID")
    public ResponseEntity<ExpenseTypeResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(expenseTypeService.getById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an expense type")
    public ResponseEntity<ExpenseTypeResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseTypeRequest request
    ) {
        return ResponseEntity.ok(expenseTypeService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an expense type")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        expenseTypeService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

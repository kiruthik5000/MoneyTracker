package com.moneytracker.backend.controllers;

import com.moneytracker.backend.dto.ExpenseGroupRequest;
import com.moneytracker.backend.dto.ExpenseGroupResponse;
import com.moneytracker.backend.services.ExpenseGroupService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expense-groups")
@RequiredArgsConstructor
@Tag(name = "Expense Groups", description = "Manage expense groups/categories")
public class ExpenseGroupController {

    private final ExpenseGroupService expenseGroupService;

    @PostMapping
    @Operation(summary = "Create an expense group")
    public ResponseEntity<ExpenseGroupResponse> create(@Valid @RequestBody ExpenseGroupRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(expenseGroupService.create(request));
    }

    @GetMapping
    @Operation(summary = "List all expense groups for the current user")
    public ResponseEntity<List<ExpenseGroupResponse>> getAll() {
        return ResponseEntity.ok(expenseGroupService.getAll());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an expense group by ID")
    public ResponseEntity<ExpenseGroupResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(expenseGroupService.getById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an expense group")
    public ResponseEntity<ExpenseGroupResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseGroupRequest request
    ) {
        return ResponseEntity.ok(expenseGroupService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an expense group")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        expenseGroupService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

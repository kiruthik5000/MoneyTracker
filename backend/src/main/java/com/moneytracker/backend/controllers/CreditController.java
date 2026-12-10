package com.moneytracker.backend.controllers;

import com.moneytracker.backend.dto.CreditRequest;
import com.moneytracker.backend.dto.CreditResponse;
import com.moneytracker.backend.dto.CreditSummaryResponse;
import com.moneytracker.backend.dto.PagedResponse;
import com.moneytracker.backend.models.CreditType;
import com.moneytracker.backend.services.CreditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/credits")
@RequiredArgsConstructor
@Tag(name = "Credits", description = "Track money owed by you (TOPAY) and money owed to you (TORECIVE)")
public class CreditController {

    private final CreditService creditService;

    @PostMapping
    @Operation(
            summary = "Create a credit entry",
            description = "Use TOPAY for money owed by you and TORECIVE for money owed to you"
    )
    public ResponseEntity<CreditResponse> create(@Valid @RequestBody CreditRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(creditService.create(request));
    }

    @GetMapping
    @Operation(
            summary = "List credit entries",
            description = "Server-side filtering, sorting, and pagination for credit entries"
    )
    public ResponseEntity<PagedResponse<CreditResponse>> getAll(
            @RequestParam(required = false) CreditType creditType,
            @RequestParam(required = false) Long personId,
            @RequestParam(required = false) Boolean settled,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(creditService.getAll(creditType, personId, settled, sortBy, sortDir, page, size));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a credit entry by ID")
    public ResponseEntity<CreditResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(creditService.getById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a credit entry")
    public ResponseEntity<CreditResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody CreditRequest request
    ) {
        return ResponseEntity.ok(creditService.update(id, request));
    }

    @PatchMapping("/{id}/settle")
    @Operation(summary = "Mark a credit entry as settled")
    public ResponseEntity<CreditResponse> settle(@PathVariable Long id) {
        return ResponseEntity.ok(creditService.settle(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a credit entry")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        creditService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/summary")
    @Operation(
            summary = "Get credit summary",
            description = "Returns unsettled totals owed by you (TOPAY), owed to you (TORECIVE), and net balance"
    )
    public ResponseEntity<CreditSummaryResponse> getSummary() {
        return ResponseEntity.ok(creditService.getSummary());
    }
}

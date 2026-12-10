package com.moneytracker.backend.controllers;

import com.moneytracker.backend.dto.analytics.*;
import com.moneytracker.backend.models.TransactionType;
import com.moneytracker.backend.services.AnalyticsService;
import com.moneytracker.backend.utils.DateTimeUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@Tag(name = "Analytics", description = "SQL-aggregated financial analytics endpoints")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/overview")
    @Operation(summary = "Get KPI overview metrics for a date range")
    public ResponseEntity<AnalyticsOverviewResponse> getOverview(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        return ResponseEntity.ok(analyticsService.getOverview(
                DateTimeUtils.parseInstant(startDate, false),
                DateTimeUtils.parseInstant(endDate, true)
        ));
    }

    @GetMapping("/cashflow")
    @Operation(summary = "Get income vs expense cashflow grouped by DAY or MONTH")
    public ResponseEntity<List<CashflowPointResponse>> getCashflow(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "DAY") String granularity
    ) {
        return ResponseEntity.ok(analyticsService.getCashflow(
                DateTimeUtils.parseInstant(startDate, false),
                DateTimeUtils.parseInstant(endDate, true),
                granularity
        ));
    }

    @GetMapping("/by-group")
    @Operation(summary = "Get transaction totals grouped by expense group")
    public ResponseEntity<List<GroupAnalyticsResponse>> getByGroup(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) TransactionType transactionType
    ) {
        return ResponseEntity.ok(analyticsService.getByGroup(
                DateTimeUtils.parseInstant(startDate, false),
                DateTimeUtils.parseInstant(endDate, true),
                transactionType
        ));
    }

    @GetMapping("/by-tag")
    @Operation(summary = "Get transaction totals grouped by expense tag")
    public ResponseEntity<List<TagAnalyticsResponse>> getByTag(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) TransactionType transactionType
    ) {
        return ResponseEntity.ok(analyticsService.getByTag(
                DateTimeUtils.parseInstant(startDate, false),
                DateTimeUtils.parseInstant(endDate, true),
                transactionType
        ));
    }

    @GetMapping("/credits-by-person")
    @Operation(summary = "Get unsettled credit balances grouped by person")
    public ResponseEntity<List<PersonCreditAnalyticsResponse>> getCreditsByPerson() {
        return ResponseEntity.ok(analyticsService.getCreditsByPerson());
    }
}

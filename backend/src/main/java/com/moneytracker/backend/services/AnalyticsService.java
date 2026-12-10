package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.analytics.*;
import com.moneytracker.backend.models.CreditType;
import com.moneytracker.backend.models.TransactionType;
import com.moneytracker.backend.models.User;
import com.moneytracker.backend.repositories.CreditRepository;
import com.moneytracker.backend.repositories.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private static final Instant DEFAULT_START = Instant.EPOCH;

    private final TransactionRepository transactionRepository;
    private final CreditRepository creditRepository;
    private final UserService userService;

    @Transactional(readOnly = true)
    public AnalyticsOverviewResponse getOverview(Instant startDate, Instant endDate) {
        User user = userService.getCurrentUser();
        Instant effectiveStart = startDate != null ? startDate : DEFAULT_START;
        Instant effectiveEnd = endDate != null ? endDate : Instant.now();

        List<Object[]> rows = transactionRepository.getOverviewAggregates(
                user.getId(), effectiveStart, effectiveEnd
        );

        double totalIncome = 0.0;
        double totalExpense = 0.0;
        long totalCount = 0L;

        for (Object[] row : rows) {
            TransactionType type = (TransactionType) row[0];
            double sum = ((Number) row[1]).doubleValue();
            long count = ((Number) row[2]).longValue();
            totalCount += count;
            if (type == TransactionType.INCOME) {
                totalIncome += sum;
            } else if (type == TransactionType.EXPENSE) {
                totalExpense += sum;
            }
        }

        double netBalance = totalIncome - totalExpense;
        double savingsRate = totalIncome > 0 ? round2((netBalance / totalIncome) * 100.0) : 0.0;

        long days = Math.max(1L, ChronoUnit.DAYS.between(effectiveStart, effectiveEnd) + 1);
        double avgDailySpend = round2(totalExpense / days);

        return AnalyticsOverviewResponse.builder()
                .totalIncome(round2(totalIncome))
                .totalExpense(round2(totalExpense))
                .netBalance(round2(netBalance))
                .savingsRate(savingsRate)
                .avgDailySpend(avgDailySpend)
                .transactionCount(totalCount)
                .build();
    }

    @Transactional(readOnly = true)
    public List<CashflowPointResponse> getCashflow(Instant startDate, Instant endDate, String granularity) {
        User user = userService.getCurrentUser();
        Instant effectiveStart = startDate != null ? startDate : DEFAULT_START;
        Instant effectiveEnd = endDate != null ? endDate : Instant.now();
        String dateFormat = "MONTH".equalsIgnoreCase(granularity) ? "YYYY-MM" : "YYYY-MM-DD";

        List<Object[]> rows = transactionRepository.getCashflowAggregates(
                user.getId(), effectiveStart, effectiveEnd, dateFormat
        );

        Map<String, CashflowPointResponse> byPeriod = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String period = (String) row[0];
            String typeStr = String.valueOf(row[1]);
            double sum = ((Number) row[2]).doubleValue();

            CashflowPointResponse point = byPeriod.computeIfAbsent(
                    period,
                    p -> CashflowPointResponse.builder().period(p).income(0.0).expense(0.0).build()
            );
            if (TransactionType.INCOME.name().equals(typeStr)) {
                point.setIncome(round2(point.getIncome() + sum));
            } else if (TransactionType.EXPENSE.name().equals(typeStr)) {
                point.setExpense(round2(point.getExpense() + sum));
            }
        }

        return List.copyOf(byPeriod.values());
    }

    @Transactional(readOnly = true)
    public List<GroupAnalyticsResponse> getByGroup(
            Instant startDate,
            Instant endDate,
            TransactionType transactionType
    ) {
        User user = userService.getCurrentUser();
        Instant effectiveStart = startDate != null ? startDate : DEFAULT_START;
        Instant effectiveEnd = endDate != null ? endDate : Instant.now();

        return transactionRepository.getAnalyticsByGroup(
                user.getId(), effectiveStart, effectiveEnd, transactionType
        );
    }

    @Transactional(readOnly = true)
    public List<TagAnalyticsResponse> getByTag(
            Instant startDate,
            Instant endDate,
            TransactionType transactionType
    ) {
        User user = userService.getCurrentUser();
        Instant effectiveStart = startDate != null ? startDate : DEFAULT_START;
        Instant effectiveEnd = endDate != null ? endDate : Instant.now();

        return transactionRepository.getAnalyticsByTag(
                user.getId(), effectiveStart, effectiveEnd, transactionType
        );
    }

    @Transactional(readOnly = true)
    public List<PersonCreditAnalyticsResponse> getCreditsByPerson() {
        User user = userService.getCurrentUser();
        List<Object[]> rows = creditRepository.getUnsettledCreditsByPerson(user.getId());

        Map<Long, PersonCreditAnalyticsResponse> byPerson = new LinkedHashMap<>();
        for (Object[] row : rows) {
            Long personId = (Long) row[0];
            String personName = (String) row[1];
            CreditType creditType = (CreditType) row[2];
            double sum = ((Number) row[3]).doubleValue();

            PersonCreditAnalyticsResponse entry = byPerson.computeIfAbsent(
                    personId,
                    id -> PersonCreditAnalyticsResponse.builder()
                            .personId(id)
                            .personName(personName)
                            .totalToPay(0.0)
                            .totalToReceive(0.0)
                            .netBalance(0.0)
                            .build()
            );

            if (creditType == CreditType.TOPAY) {
                entry.setTotalToPay(round2(entry.getTotalToPay() + sum));
            } else if (creditType == CreditType.TORECIVE) {
                entry.setTotalToReceive(round2(entry.getTotalToReceive() + sum));
            }
            entry.setNetBalance(round2(entry.getTotalToReceive() - entry.getTotalToPay()));
        }

        return List.copyOf(byPerson.values());
    }

    private static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}

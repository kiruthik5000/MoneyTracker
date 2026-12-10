package com.moneytracker.backend.utils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;

public final class DateTimeUtils {

    private DateTimeUtils() {
    }

    /**
     * Parses an ISO-8601 Instant (e.g. 2026-12-01T00:00:00Z) or LocalDate (e.g. 2026-12-01).
     * When a LocalDate is provided and endOfDay is true, returns 23:59:59.999999999Z of that date.
     */
    public static Instant parseInstant(String value, boolean endOfDay) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        try {
            return Instant.parse(trimmed);
        } catch (DateTimeParseException ignored) {
            try {
                LocalDate date = LocalDate.parse(trimmed);
                return endOfDay
                        ? date.atTime(LocalTime.MAX).toInstant(ZoneOffset.UTC)
                        : date.atStartOfDay(ZoneOffset.UTC).toInstant();
            } catch (DateTimeParseException ex) {
                throw new IllegalArgumentException(
                        "Invalid date format: '" + value + "'. Expected ISO-8601 Instant or YYYY-MM-DD."
                );
            }
        }
    }
}

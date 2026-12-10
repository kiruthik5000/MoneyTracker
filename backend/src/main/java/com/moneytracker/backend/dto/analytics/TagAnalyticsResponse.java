package com.moneytracker.backend.dto.analytics;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TagAnalyticsResponse {
    private Long tagId;
    private String tagName;
    private Double totalAmount;
    private Long count;
}

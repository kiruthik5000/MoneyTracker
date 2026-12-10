package com.moneytracker.backend.dto.analytics;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class GroupAnalyticsResponse {
    private Long groupId;
    private String groupName;
    private String colour;
    private Double totalAmount;
    private Long count;
}

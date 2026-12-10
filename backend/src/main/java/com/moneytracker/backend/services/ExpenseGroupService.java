package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.ExpenseGroupRequest;
import com.moneytracker.backend.dto.ExpenseGroupResponse;
import com.moneytracker.backend.exceptions.ResourceNotFoundException;
import com.moneytracker.backend.models.ExpenseGroup;
import com.moneytracker.backend.models.User;
import com.moneytracker.backend.repositories.ExpenseGroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ExpenseGroupService {

    private final ExpenseGroupRepository expenseGroupRepository;
    private final UserService userService;

    public ExpenseGroupResponse create(ExpenseGroupRequest request) {
        User user = userService.getCurrentUser();
        ExpenseGroup group = new ExpenseGroup();
        group.setGroupName(request.getGroupName());
        group.setColour(request.getColour());
        group.setCreatedBy(user);
        return toResponse(expenseGroupRepository.save(group));
    }

    public List<ExpenseGroupResponse> getAll() {
        User user = userService.getCurrentUser();
        return expenseGroupRepository.findByCreatedById(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ExpenseGroupResponse getById(Long id) {
        return toResponse(findOwnedGroup(id));
    }

    public ExpenseGroupResponse update(Long id, ExpenseGroupRequest request) {
        ExpenseGroup group = findOwnedGroup(id);
        group.setGroupName(request.getGroupName());
        group.setColour(request.getColour());
        return toResponse(expenseGroupRepository.save(group));
    }

    public void delete(Long id) {
        ExpenseGroup group = findOwnedGroup(id);
        expenseGroupRepository.delete(group);
    }

    public ExpenseGroup findOwnedGroup(Long id) {
        User user = userService.getCurrentUser();
        return expenseGroupRepository.findByIdAndCreatedById(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense group not found with id: " + id));
    }

    private ExpenseGroupResponse toResponse(ExpenseGroup group) {
        return ExpenseGroupResponse.builder()
                .id(group.getId())
                .groupName(group.getGroupName())
                .colour(group.getColour())
                .createdAt(group.getCreatedAt())
                .updatedAt(group.getUpdatedAt())
                .build();
    }
}

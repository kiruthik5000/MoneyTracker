package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.ExpenseTypeRequest;
import com.moneytracker.backend.dto.ExpenseTypeResponse;
import com.moneytracker.backend.exceptions.ResourceNotFoundException;
import com.moneytracker.backend.models.ExpenseType;
import com.moneytracker.backend.models.User;
import com.moneytracker.backend.repositories.ExpenseTypeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ExpenseTypeService {

    private final ExpenseTypeRepository expenseTypeRepository;
    private final UserService userService;

    public ExpenseTypeResponse create(ExpenseTypeRequest request) {
        User user = userService.getCurrentUser();
        ExpenseType type = new ExpenseType();
        type.setTagName(request.getTagName());
        type.setCreatedBy(user);
        return toResponse(expenseTypeRepository.save(type));
    }

    public List<ExpenseTypeResponse> getAll() {
        User user = userService.getCurrentUser();
        return expenseTypeRepository.findByCreatedById(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ExpenseTypeResponse getById(Long id) {
        return toResponse(findOwnedType(id));
    }

    public ExpenseTypeResponse update(Long id, ExpenseTypeRequest request) {
        ExpenseType type = findOwnedType(id);
        type.setTagName(request.getTagName());
        return toResponse(expenseTypeRepository.save(type));
    }

    public void delete(Long id) {
        ExpenseType type = findOwnedType(id);
        expenseTypeRepository.delete(type);
    }

    public ExpenseType findOwnedType(Long id) {
        User user = userService.getCurrentUser();
        return expenseTypeRepository.findByIdAndCreatedById(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Expense type not found with id: " + id));
    }

    private ExpenseTypeResponse toResponse(ExpenseType type) {
        return ExpenseTypeResponse.builder()
                .id(type.getId())
                .tagName(type.getTagName())
                .createdAt(type.getCreatedAt())
                .updatedAt(type.getUpdatedAt())
                .build();
    }
}

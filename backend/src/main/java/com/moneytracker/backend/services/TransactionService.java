package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.PagedResponse;
import com.moneytracker.backend.dto.TransactionRequest;
import com.moneytracker.backend.dto.TransactionResponse;
import com.moneytracker.backend.dto.TransactionSummaryResponse;
import com.moneytracker.backend.exceptions.ResourceNotFoundException;
import com.moneytracker.backend.models.*;
import com.moneytracker.backend.repositories.TransactionRepository;
import com.moneytracker.backend.specifications.TransactionSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final ExpenseTypeService expenseTypeService;
    private final ExpenseGroupService expenseGroupService;
    private final UserService userService;

    @Transactional
    public TransactionResponse create(TransactionRequest request) {
        User user = userService.getCurrentUser();
        ExpenseType expenseType = expenseTypeService.findOwnedType(request.getExpenseTypeId());
        ExpenseGroup expenseGroup = expenseGroupService.findOwnedGroup(request.getExpenseGroupId());

        Transaction tx = new Transaction();
        tx.setName(request.getName());
        tx.setDescription(request.getDescription());
        tx.setAmount(request.getAmount());
        tx.setTransactionType(request.getTransactionType());
        tx.setExpenseType(expenseType);
        tx.setExpenseGroup(expenseGroup);
        tx.setCreatedBy(user);
        if (request.getCreatedAt() != null) {
            tx.setCreatedAt(request.getCreatedAt());
        }

        return toResponse(transactionRepository.save(tx));
    }

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "amount", "name");

    @Transactional(readOnly = true)
    public PagedResponse<TransactionResponse> getAll(
            TransactionType type,
            Instant startDate,
            Instant endDate,
            List<Long> expenseTypeIds,
            Long expenseGroupId,
            String search,
            String sortBy,
            String sortDir,
            int page,
            int size
    ) {
        User user = userService.getCurrentUser();
        String safeSortBy = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by(direction, safeSortBy));

        Specification<Transaction> spec = TransactionSpecification.withFilters(
                user.getId(), type, startDate, endDate, expenseTypeIds, expenseGroupId, search
        );
        Page<TransactionResponse> result = transactionRepository.findAll(spec, pageable).map(this::toResponse);
        return PagedResponse.from(result);
    }

    @Transactional(readOnly = true)
    public TransactionResponse getById(Long id) {
        return toResponse(findOwnedTransaction(id));
    }

    @Transactional
    public TransactionResponse update(Long id, TransactionRequest request) {
        Transaction tx = findOwnedTransaction(id);
        ExpenseType expenseType = expenseTypeService.findOwnedType(request.getExpenseTypeId());
        ExpenseGroup expenseGroup = expenseGroupService.findOwnedGroup(request.getExpenseGroupId());

        tx.setName(request.getName());
        tx.setDescription(request.getDescription());
        tx.setAmount(request.getAmount());
        tx.setTransactionType(request.getTransactionType());
        tx.setExpenseType(expenseType);
        tx.setExpenseGroup(expenseGroup);
        if (request.getCreatedAt() != null) {
            tx.setCreatedAt(request.getCreatedAt());
        }

        return toResponse(transactionRepository.save(tx));
    }

    @Transactional
    public void delete(Long id) {
        Transaction tx = findOwnedTransaction(id);
        transactionRepository.delete(tx);
    }

    @Transactional(readOnly = true)
    public TransactionSummaryResponse getSummary() {
        User user = userService.getCurrentUser();
        List<Transaction> all = transactionRepository.findByCreatedById(user.getId());

        double totalIncome = all.stream()
                .filter(t -> t.getTransactionType() == TransactionType.INCOME)
                .mapToDouble(Transaction::getAmount)
                .sum();
        double totalExpense = all.stream()
                .filter(t -> t.getTransactionType() == TransactionType.EXPENSE)
                .mapToDouble(Transaction::getAmount)
                .sum();

        return TransactionSummaryResponse.builder()
                .totalIncome(totalIncome)
                .totalExpense(totalExpense)
                .netBalance(totalIncome - totalExpense)
                .build();
    }

    private Transaction findOwnedTransaction(Long id) {
        User user = userService.getCurrentUser();
        return transactionRepository.findByIdAndCreatedById(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found with id: " + id));
    }

    private TransactionResponse toResponse(Transaction tx) {
        return TransactionResponse.builder()
                .id(tx.getId())
                .name(tx.getName())
                .description(tx.getDescription())
                .amount(tx.getAmount())
                .transactionType(tx.getTransactionType())
                .expenseTypeId(tx.getExpenseType().getId())
                .expenseTypeName(tx.getExpenseType().getTagName())
                .expenseGroupId(tx.getExpenseGroup().getId())
                .expenseGroupName(tx.getExpenseGroup().getGroupName())
                .createdAt(tx.getCreatedAt())
                .updatedAt(tx.getUpdatedAt())
                .build();
    }
}

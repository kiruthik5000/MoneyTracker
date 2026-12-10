package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.CreditRequest;
import com.moneytracker.backend.dto.CreditResponse;
import com.moneytracker.backend.dto.CreditSummaryResponse;
import com.moneytracker.backend.dto.PagedResponse;
import com.moneytracker.backend.exceptions.ResourceNotFoundException;
import com.moneytracker.backend.models.Credit;
import com.moneytracker.backend.models.CreditType;
import com.moneytracker.backend.models.Person;
import com.moneytracker.backend.models.User;
import com.moneytracker.backend.repositories.CreditRepository;
import com.moneytracker.backend.specifications.CreditSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class CreditService {

    private final CreditRepository creditRepository;
    private final PersonService personService;
    private final UserService userService;

    @Transactional
    public CreditResponse create(CreditRequest request) {
        User user = userService.getCurrentUser();
        Person person = personService.findOwnedPerson(request.getPersonId());

        Credit credit = new Credit();
        credit.setCreditType(request.getCreditType());
        credit.setAmount(request.getAmount());
        credit.setDescription(request.getDescription());
        credit.setPerson(person);
        credit.setCreatedBy(user);
        credit.setSettled(Boolean.TRUE.equals(request.getSettled()));

        return toResponse(creditRepository.save(credit));
    }

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "amount");

    @Transactional(readOnly = true)
    public PagedResponse<CreditResponse> getAll(
            CreditType creditType,
            Long personId,
            Boolean settled,
            String sortBy,
            String sortDir,
            int page,
            int size
    ) {
        User user = userService.getCurrentUser();
        String safeSortBy = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), Sort.by(direction, safeSortBy));

        Specification<Credit> spec = CreditSpecification.withFilters(
                user.getId(), creditType, personId, settled
        );
        Page<CreditResponse> result = creditRepository.findAll(spec, pageable).map(this::toResponse);
        return PagedResponse.from(result);
    }

    @Transactional(readOnly = true)
    public CreditResponse getById(Long id) {
        return toResponse(findOwnedCredit(id));
    }

    @Transactional
    public CreditResponse update(Long id, CreditRequest request) {
        Credit credit = findOwnedCredit(id);
        Person person = personService.findOwnedPerson(request.getPersonId());

        credit.setCreditType(request.getCreditType());
        credit.setAmount(request.getAmount());
        credit.setDescription(request.getDescription());
        credit.setPerson(person);
        if (request.getSettled() != null) {
            credit.setSettled(request.getSettled());
        }

        return toResponse(creditRepository.save(credit));
    }

    @Transactional
    public CreditResponse settle(Long id) {
        Credit credit = findOwnedCredit(id);
        credit.setSettled(true);
        return toResponse(creditRepository.save(credit));
    }

    @Transactional
    public void delete(Long id) {
        Credit credit = findOwnedCredit(id);
        creditRepository.delete(credit);
    }

    @Transactional(readOnly = true)
    public CreditSummaryResponse getSummary() {
        User user = userService.getCurrentUser();
        List<Credit> unsettled = creditRepository.findByCreatedById(user.getId())
                .stream()
                .filter(c -> !c.isSettled())
                .toList();

        double totalOwedByYou = unsettled.stream()
                .filter(c -> c.getCreditType() == CreditType.TOPAY)
                .mapToDouble(Credit::getAmount)
                .sum();

        double totalOwedToYou = unsettled.stream()
                .filter(c -> c.getCreditType() == CreditType.TORECIVE)
                .mapToDouble(Credit::getAmount)
                .sum();

        return CreditSummaryResponse.builder()
                .totalOwedByYou(totalOwedByYou)
                .totalOwedToYou(totalOwedToYou)
                .netBalance(totalOwedToYou - totalOwedByYou)
                .build();
    }

    private Credit findOwnedCredit(Long id) {
        User user = userService.getCurrentUser();
        return creditRepository.findByIdAndCreatedById(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Credit not found with id: " + id));
    }

    private CreditResponse toResponse(Credit credit) {
        return CreditResponse.builder()
                .id(credit.getId())
                .creditType(credit.getCreditType())
                .amount(credit.getAmount())
                .description(credit.getDescription())
                .settled(credit.isSettled())
                .personId(credit.getPerson().getId())
                .personName(credit.getPerson().getPerson())
                .createdAt(credit.getCreatedAt())
                .updatedAt(credit.getUpdatedAt())
                .build();
    }
}

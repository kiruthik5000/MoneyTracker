package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.UpdateUserRequest;
import com.moneytracker.backend.dto.UserResponse;
import com.moneytracker.backend.exceptions.ResourceNotFoundException;
import com.moneytracker.backend.models.User;
import com.moneytracker.backend.repositories.UserRepository;
import com.moneytracker.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication.getPrincipal() instanceof CustomUserDetails principal) {
            return principal.getUser();
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    public UserResponse getProfile() {
        return toResponse(getCurrentUser());
    }

    public UserResponse updateProfile(UpdateUserRequest request) {
        User user = getCurrentUser();
        user.setName(request.getName());
        if (request.getDefaultCurrency() != null && !request.getDefaultCurrency().isBlank()) {
            user.setDefaultCurrency(request.getDefaultCurrency());
        }
        return toResponse(userRepository.save(user));
    }

    private UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .defaultCurrency(user.getDefaultCurrency())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}

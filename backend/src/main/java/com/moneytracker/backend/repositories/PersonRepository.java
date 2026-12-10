package com.moneytracker.backend.repositories;

import com.moneytracker.backend.models.Person;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PersonRepository extends JpaRepository<Person, Long> {
    List<Person> findByCreatedById(Long userId);
    Optional<Person> findByIdAndCreatedById(Long id, Long userId);
}

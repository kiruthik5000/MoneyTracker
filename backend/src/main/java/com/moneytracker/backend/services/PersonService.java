package com.moneytracker.backend.services;

import com.moneytracker.backend.dto.PersonRequest;
import com.moneytracker.backend.dto.PersonResponse;
import com.moneytracker.backend.exceptions.ResourceNotFoundException;
import com.moneytracker.backend.models.Person;
import com.moneytracker.backend.models.User;
import com.moneytracker.backend.repositories.PersonRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PersonService {

    private final PersonRepository personRepository;
    private final UserService userService;

    public PersonResponse create(PersonRequest request) {
        User user = userService.getCurrentUser();
        Person person = new Person();
        person.setPerson(request.getPerson());
        person.setCreatedBy(user);
        return toResponse(personRepository.save(person));
    }

    public List<PersonResponse> getAll() {
        User user = userService.getCurrentUser();
        return personRepository.findByCreatedById(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public PersonResponse getById(Long id) {
        return toResponse(findOwnedPerson(id));
    }

    public PersonResponse update(Long id, PersonRequest request) {
        Person person = findOwnedPerson(id);
        person.setPerson(request.getPerson());
        return toResponse(personRepository.save(person));
    }

    public void delete(Long id) {
        Person person = findOwnedPerson(id);
        personRepository.delete(person);
    }

    public Person findOwnedPerson(Long id) {
        User user = userService.getCurrentUser();
        return personRepository.findByIdAndCreatedById(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Person not found with id: " + id));
    }

    private PersonResponse toResponse(Person person) {
        return PersonResponse.builder()
                .id(person.getId())
                .person(person.getPerson())
                .createdAt(person.getCreatedAt())
                .updatedAt(person.getUpdatedAt())
                .build();
    }
}

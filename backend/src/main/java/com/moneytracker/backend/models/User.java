package com.moneytracker.backend.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "users")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class User extends BaseEntity{

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    private String defaultCurrency;

    @OneToMany(
            mappedBy = "createdBy",
            cascade = CascadeType.ALL
    )
    private List<ExpenseType> expenseTypes = new ArrayList<>();

    @OneToMany(
            mappedBy = "createdBy",
            cascade = CascadeType.ALL
    )
    private List<ExpenseGroup> expenseGroups = new ArrayList<>();

    @OneToMany(
            mappedBy = "createdBy",
            cascade = CascadeType.ALL
    )
    private List<Person> people = new ArrayList<>();
}

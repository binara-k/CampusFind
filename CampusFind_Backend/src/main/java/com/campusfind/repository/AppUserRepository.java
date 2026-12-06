package com.campusfind.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusfind.entity.AppUser;

public interface AppUserRepository
        extends JpaRepository<AppUser, Integer> {

    Optional<AppUser> findByEmailIgnoreCase(
            String email
    );

    boolean existsByEmailIgnoreCase(
            String email
    );

    boolean existsByEmailIgnoreCaseAndUserIdNot(
            String email,
            Integer userId
    );
}
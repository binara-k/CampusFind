package com.campusfind.entity;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "app_user")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Integer userId;

    @Column(
        name = "first_name",
        nullable = false,
        length = 50
    )
    private String firstName;

    @Column(
        name = "last_name",
        nullable = false,
        length = 50
    )
    private String lastName;

    @Column(
        name = "email",
        nullable = false,
        unique = true,
        length = 100
    )
    private String email;

    @Column(
        name = "phone_number",
        nullable = false,
        length = 15
    )
    private String phoneNumber;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(
        name = "password",
        nullable = false,
        length = 255
    )
    private String password;

    @Column(
        name = "role",
        nullable = false,
        length = 20
    )
    private String role;

    @Column(
        name = "registration_date",
        nullable = false
    )
    private LocalDate registrationDate;

    @Column(
        name = "status",
        nullable = false,
        length = 20
    )
    private String status;

    @Column(
        name = "profile_image_url",
        length = 500
    )
    private String profileImageUrl;

    @PrePersist
    public void setDefaultValues() {

        if (registrationDate == null) {
            registrationDate = LocalDate.now();
        }

        if (role == null || role.isBlank()) {
            role = "Student";
        }

        if (status == null || status.isBlank()) {
            status = "Active";
        }
    }
}

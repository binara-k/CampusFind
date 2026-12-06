package com.campusfind.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "claim")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Claim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "claim_id")
    private Integer claimId;

    @Column(
            name = "claim_date",
            nullable = false
    )
    private LocalDate claimDate;

    @Column(
            name = "proof_description",
            nullable = false,
            length = 500
    )
    private String proofDescription;

    @Column(
            name = "status",
            nullable = false,
            length = 50
    )
    private String status;

    @Column(
            name = "claimant_name",
            nullable = false,
            length = 150
    )
    private String claimantName;

    @Column(
            name = "claimant_email",
            nullable = false,
            length = 150
    )
    private String claimantEmail;

    @Column(
            name = "claimant_phone",
            length = 30
    )
    private String claimantPhone;

    @Column(
            name = "finder_confirmed",
            nullable = false
    )
    private Boolean finderConfirmed;

    @Column(
            name = "claimant_confirmed",
            nullable = false
    )
    private Boolean claimantConfirmed;

    @Column(
            name = "finder_confirmed_at"
    )
    private LocalDateTime finderConfirmedAt;

    @Column(
            name = "claimant_confirmed_at"
    )
    private LocalDateTime claimantConfirmedAt;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private AppUser user;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
            name = "found_item_id",
            nullable = false
    )
    private FoundItem foundItem;

    @PrePersist
    public void prePersist() {

        if (claimDate == null) {
            claimDate = LocalDate.now();
        }

        if (status == null || status.isBlank()) {
            status = "Pending";
        }

        if (finderConfirmed == null) {
            finderConfirmed = false;
        }

        if (claimantConfirmed == null) {
            claimantConfirmed = false;
        }
    }
}
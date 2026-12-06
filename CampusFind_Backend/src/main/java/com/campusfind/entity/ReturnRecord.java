package com.campusfind.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "return_record")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReturnRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "return_id")
    private Integer returnId;

    @Column(
            name = "return_date",
            nullable = false
    )
    private LocalDateTime returnDate;

    @Column(
            name = "receiver_name",
            nullable = false,
            length = 150
    )
    private String receiverName;

    @Column(
            name = "handover_location",
            length = 200
    )
    private String handoverLocation;

    @Column(
            length = 500
    )
    private String remarks;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(
            name = "claim_id",
            nullable = false,
            unique = true
    )
    private Claim claim;

    @PrePersist
    public void prePersist() {

        if (returnDate == null) {
            returnDate = LocalDateTime.now();
        }

        if (receiverName == null || receiverName.isBlank()) {
            receiverName = "Claimant";
        }

        if (remarks == null) {
            remarks = "";
        }
    }
}
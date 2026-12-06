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
@Table(name = "lost_item")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class LostItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "lost_item_id")
    private Integer lostItemId;

    @Column(
        name = "item_name",
        nullable = false,
        length = 100
    )
    private String itemName;

    @Column(length = 500)
    private String description;

    @Column(
        name = "lost_date",
        nullable = false
    )
    private LocalDate lostDate;

    @Column(
        name = "lost_location",
        nullable = false,
        length = 100
    )
    private String lostLocation;

    @Column(
        name = "report_date",
        nullable = false
    )
    private LocalDateTime reportDate;

    @Column(
        nullable = false,
        length = 20
    )
    private String status;

    @Column(
        name = "image_url",
        length = 255
    )
    private String imageUrl;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
        name = "user_id",
        nullable = false
    )
    private AppUser user;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
        name = "category_id",
        nullable = false
    )
    private Category category;

    @PrePersist
    public void prePersist() {

        if (reportDate == null) {
            reportDate = LocalDateTime.now();
        }

        if (status == null || status.isBlank()) {
            status = "Lost";
        }
    }
}
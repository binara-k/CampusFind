
package com.campusfind.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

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

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "found_item")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FoundItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "found_item_id")
    private Integer foundItemId;

    @NotBlank(message = "Item name is required.")
    @Size(
        max = 100,
        message = "Item name cannot exceed 100 characters."
    )
    @Column(
        name = "item_name",
        nullable = false,
        length = 100
    )
    private String itemName;

    @NotBlank(message = "Description is required.")
    @Size(
        min = 50,
        max = 500,
        message = "Description must contain between 50 and 500 characters."
    )
    @Column(
        name = "description",
        nullable = false,
        length = 500
    )
    private String description;

    @Column(
        name = "found_date",
        nullable = false
    )
    private LocalDate foundDate;

    @Column(
        name = "found_time",
        nullable = true
    )
    private LocalTime foundTime;

    @NotBlank(message = "Found location is required.")
    @Size(
        max = 150,
        message = "Found location cannot exceed 150 characters."
    )
    @Column(
        name = "found_location",
        nullable = false,
        length = 150
    )
    private String foundLocation;

    @Column(
        name = "report_date",
        nullable = false
    )
    private LocalDateTime reportDate;

    @Size(
        max = 200,
        message = "Storage location cannot exceed 200 characters."
    )
    @Column(
        name = "storage_location",
        nullable = true,
        length = 200
    )
    private String storageLocation;

    @Column(
        name = "status",
        nullable = false,
        length = 50
    )
    private String status;

    @Column(
        name = "image_url",
        length = 500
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

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(
        name = "related_lost_item_id",
        nullable = true
    )
    private LostItem relatedLostItem;

    @PrePersist
    public void prePersist() {

        if (reportDate == null) {
            reportDate = LocalDateTime.now();
        }

        if (status == null || status.isBlank()) {
            status = "Available";
        }
    }
}


package com.campusfind.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FoundItemRequestDTO {

    @NotBlank(message = "Item name is required.")
    @Size(
        max = 100,
        message = "Item name cannot exceed 100 characters."
    )
    private String itemName;

    @NotBlank(message = "Description is required.")
    @Size(
        min = 50,
        max = 500,
        message = "Description must contain between 50 and 500 characters."
    )
    private String description;

    @NotNull(message = "Found date is required.")
    private LocalDate foundDate;

    @JsonFormat(pattern = "HH:mm")
    private LocalTime foundTime;

    @NotBlank(message = "Found location is required.")
    @Size(
        max = 150,
        message = "Found location cannot exceed 150 characters."
    )
    private String foundLocation;

    @Size(
        max = 200,
        message = "Storage location cannot exceed 200 characters."
    )
    private String storageLocation;

    @NotNull(message = "User ID is required.")
    private Integer userId;

    @NotNull(message = "Category ID is required.")
    private Integer categoryId;

    private String imageUrl;

    private Integer lostItemId;
}

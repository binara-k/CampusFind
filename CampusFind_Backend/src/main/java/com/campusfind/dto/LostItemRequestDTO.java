package com.campusfind.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LostItemRequestDTO {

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
            message = "Description must contain between 75 and 500 characters."
    )
    private String description;

    @NotNull(message = "Lost date is required.")
    private LocalDate lostDate;

    @NotBlank(message = "Lost location is required.")
    @Size(
            max = 150,
            message = "Lost location cannot exceed 150 characters."
    )
    private String lostLocation;

    @NotNull(message = "User ID is required.")
    private Integer userId;

    @NotNull(message = "Category ID is required.")
    private Integer categoryId;

    private String imageUrl;
}
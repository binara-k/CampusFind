
package com.campusfind.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class FoundItemResponseDTO {

    private Integer foundItemId;

    private Integer userId;

    private String itemName;

    private String description;

    private LocalDate foundDate;

    private String foundLocation;

    private LocalDateTime reportDate;

    private String status;

    private String imageUrl;

    private String categoryName;

    private String finderName;

    private String storageLocation;
}

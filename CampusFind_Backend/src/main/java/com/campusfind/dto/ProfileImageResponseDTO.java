package com.campusfind.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProfileImageResponseDTO {

    private Integer userId;

    private String profileImageUrl;

    private String message;
}
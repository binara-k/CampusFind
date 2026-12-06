
package com.campusfind.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ClaimRequestDTO {

    @NotBlank(
            message = "Claimant name is required."
    )
    @Size(
            min = 2,
            max = 150,
            message = "Claimant name must contain between 2 and 150 characters."
    )
    private String claimantName;

    @NotBlank(
            message = "Claimant email is required."
    )
    @Email(
            message = "Please enter a valid email address."
    )
    @Size(
            max = 150,
            message = "Email address cannot exceed 150 characters."
    )
    private String claimantEmail;

    @Size(
            max = 30,
            message = "Phone number cannot exceed 30 characters."
    )
    private String claimantPhone;

    @NotBlank(
            message = "Proof description is required."
    )
    @Size(
            min = 50,
            max = 500,
            message = "Proof description must contain between 50 and 500 characters."
    )
    private String proofDescription;

    @NotNull(
            message = "User ID is required."
    )
    private Integer userId;

    @NotNull(
            message = "Found item ID is required."
    )
    private Integer foundItemId;
}

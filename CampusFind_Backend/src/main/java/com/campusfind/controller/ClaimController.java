
package com.campusfind.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.campusfind.dto.ClaimRequestDTO;
import com.campusfind.entity.Claim;
import com.campusfind.service.ClaimService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/claims")
public class ClaimController {

    @Autowired
    private ClaimService claimService;

    @PostMapping
    public ResponseEntity<Claim> createClaim(
            @Valid
            @RequestBody ClaimRequestDTO dto
    ) {

        Claim savedClaim =
                claimService.createClaim(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedClaim);
    }

    @GetMapping
    public ResponseEntity<List<Claim>> getAllClaims() {

        return ResponseEntity.ok(
                claimService.getAllClaims()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<Claim> getClaimById(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                claimService.getClaimById(id)
        );
    }

    @GetMapping("/status")
    public ResponseEntity<List<Claim>> getClaimsByStatus(
            @RequestParam String status
    ) {

        return ResponseEntity.ok(
                claimService.getClaimsByStatus(status)
        );
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Claim>> getClaimsByUser(
            @PathVariable Integer userId
    ) {

        return ResponseEntity.ok(
                claimService.getClaimsByUser(userId)
        );
    }

    @GetMapping("/found-item/{foundItemId}")
    public ResponseEntity<List<Claim>> getClaimsByFoundItem(
            @PathVariable Integer foundItemId
    ) {

        return ResponseEntity.ok(
                claimService.getClaimsByFoundItem(foundItemId)
        );
    }

    @GetMapping("/{claimId}/handover-details")
    public ResponseEntity<Map<String, Object>> getHandoverDetails(
            @PathVariable Integer claimId,
            @RequestParam Integer userId
    ) {

        return ResponseEntity.ok(
                claimService.getHandoverDetails(
                        claimId,
                        userId
                )
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<Claim> updateClaim(
            @PathVariable Integer id,
            @RequestBody Claim claim
    ) {

        return ResponseEntity.ok(
                claimService.updateClaim(id, claim)
        );
    }

    @PutMapping("/{claimId}/finder-confirm")
    public ResponseEntity<Claim> confirmFinderHandover(
            @PathVariable Integer claimId,
            @RequestParam Integer userId
    ) {

        return ResponseEntity.ok(
                claimService.confirmFinderHandover(
                        claimId,
                        userId
                )
        );
    }

    @PutMapping("/{claimId}/claimant-confirm")
    public ResponseEntity<Claim> confirmClaimantReceipt(
            @PathVariable Integer claimId,
            @RequestParam Integer userId
    ) {

        return ResponseEntity.ok(
                claimService.confirmClaimantReceipt(
                        claimId,
                        userId
                )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteClaim(
            @PathVariable Integer id
    ) {

        claimService.deleteClaim(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Claim withdrawn successfully."
                )
        );
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(
            RuntimeException exception
    ) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {
            message = "An unexpected error occurred.";
        }

        return ResponseEntity
                .badRequest()
                .body(
                        Map.of(
                                "message",
                                message
                        )
                );
    }
}

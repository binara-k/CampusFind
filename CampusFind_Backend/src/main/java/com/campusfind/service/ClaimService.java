
package com.campusfind.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusfind.dto.ClaimRequestDTO;
import com.campusfind.entity.AppUser;
import com.campusfind.entity.Claim;
import com.campusfind.entity.FoundItem;
import com.campusfind.entity.LostItem;
import com.campusfind.entity.ReturnRecord;
import com.campusfind.repository.AppUserRepository;
import com.campusfind.repository.ClaimRepository;
import com.campusfind.repository.FoundItemRepository;

@Service
public class ClaimService {

    @Autowired
    private ClaimRepository claimRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private FoundItemRepository foundItemRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private ReturnRecordService returnRecordService;

    @Transactional
    public Claim createClaim(ClaimRequestDTO dto) {

        validateCreateRequest(dto);

        AppUser claimant =
                appUserRepository.findById(dto.getUserId())
                        .orElseThrow(() ->
                                new RuntimeException("User not found.")
                        );

        ensureUserCanUseProtectedFeatures(claimant);

        FoundItem foundItem =
                foundItemRepository.findById(dto.getFoundItemId())
                        .orElseThrow(() ->
                                new RuntimeException("Found item not found.")
                        );

        if (!"Available".equalsIgnoreCase(foundItem.getStatus())) {
            throw new RuntimeException(
                    "This item is no longer available for claiming."
            );
        }

        AppUser finder = foundItem.getUser();

        if (finder != null
                && finder.getUserId() != null
                && finder.getUserId().equals(claimant.getUserId())) {

            throw new RuntimeException(
                    "You cannot claim an item that you reported as found."
            );
        }

        // Prevent the same user from claiming the same Found Item twice.
        boolean duplicateClaim =
                claimRepository
                        .existsByUserUserIdAndFoundItemFoundItemId(
                                claimant.getUserId(),
                                foundItem.getFoundItemId()
                        );

        if (duplicateClaim) {
            throw new RuntimeException(
                    "You have already submitted a claim for this item."
            );
        }

        /*
         * MATCHING CLAIM RESTRICTIONS
         *
         * A Lost Item can have multiple linked Found Reports.
         * However, the same user can have only one active claim
         * across all those linked Found Reports.
         */

        LostItem relatedLostItem = foundItem.getRelatedLostItem();

        if (relatedLostItem != null) {

            if ("Returned".equalsIgnoreCase(relatedLostItem.getStatus())) {
                throw new RuntimeException(
                        "This lost item has already been returned. "
                                + "No more claims can be submitted."
                );
            }

            boolean hasActiveClaim =
                    claimRepository.existsActiveClaimForLostItem(
                            claimant.getUserId(),
                            relatedLostItem.getLostItemId(),
                            List.of(
                                    "pending",
                                    "approved",
                                    "awaiting claimant confirmation"
                            )
                    );

            if (hasActiveClaim) {
                throw new RuntimeException(
                        "You already have an active claim for another found report "
                                + "linked to this lost item. Please wait until that "
                                + "claim is completed or rejected."
                );
            }
        }

        // Use the contact details entered in this particular claim.
        String claimantName = dto.getClaimantName().trim();

        Claim claim = new Claim();

        claim.setClaimDate(LocalDate.now());
        claim.setProofDescription(dto.getProofDescription().trim());
        claim.setClaimantName(claimantName);
        claim.setClaimantEmail(dto.getClaimantEmail().trim());
        claim.setClaimantPhone(
                dto.getClaimantPhone() == null
                        || dto.getClaimantPhone().isBlank()
                        ? null
                        : dto.getClaimantPhone().trim()
        );
        claim.setStatus("Pending");
        claim.setFinderConfirmed(false);
        claim.setClaimantConfirmed(false);
        claim.setFinderConfirmedAt(null);
        claim.setClaimantConfirmedAt(null);
        claim.setUser(claimant);
        claim.setFoundItem(foundItem);

        Claim savedClaim = claimRepository.save(claim);

        if (finder != null && finder.getUserId() != null) {

            notificationService.createCustomizedNotification(
                    finder.getUserId(),
                    claimantName
                            + " submitted a claim for \""
                            + foundItem.getItemName()
                            + "\". Open My Reports to review it.",
                    "CLAIM_SUBMITTED",
                    "/my-reports"
            );
        }

        return savedClaim;
    }

    public List<Claim> getAllClaims() {
        return claimRepository.findAll();
    }

    public Claim getClaimById(Integer id) {

        return claimRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Claim not found.")
                );
    }

    public List<Claim> getClaimsByStatus(String status) {

        if (status == null || status.isBlank()) {
            throw new RuntimeException("Claim status is required.");
        }

        return claimRepository.findByStatus(status.trim());
    }

    public List<Claim> getClaimsByUser(Integer userId) {

        if (userId == null || !appUserRepository.existsById(userId)) {
            throw new RuntimeException("User not found.");
        }

        return claimRepository.findByUserUserId(userId);
    }

    public List<Claim> getClaimsByFoundItem(Integer foundItemId) {

        if (foundItemId == null
                || !foundItemRepository.existsById(foundItemId)) {

            throw new RuntimeException("Found item not found.");
        }

        return claimRepository.findByFoundItemFoundItemId(foundItemId);
    }

    @Transactional
    public Claim updateClaim(Integer id, Claim updatedClaim) {

        if (updatedClaim == null) {
            throw new RuntimeException(
                    "Updated claim information is required."
            );
        }

        Claim claim = getClaimById(id);

        if (updatedClaim.getProofDescription() != null
                && !updatedClaim.getProofDescription().isBlank()) {

            if (!"Pending".equalsIgnoreCase(claim.getStatus())) {
                throw new RuntimeException(
                        "Only pending claims can be edited."
                );
            }

            String proofDescription =
                    updatedClaim.getProofDescription().trim();

            validateProofDescription(proofDescription);

            claim.setProofDescription(proofDescription);
        }

        if (updatedClaim.getStatus() != null
                && !updatedClaim.getStatus().isBlank()) {

            String newStatus =
                    normalizeAdminStatus(updatedClaim.getStatus());

            if (!"Pending".equalsIgnoreCase(claim.getStatus())) {
                throw new RuntimeException(
                        "Only pending claims can be approved or rejected."
                );
            }

            if ("Approved".equalsIgnoreCase(newStatus)) {
                return approveClaim(claim);
            }

            return rejectClaim(claim, true);
        }

        return claimRepository.save(claim);
    }

    @Transactional
    public Map<String, Object> getHandoverDetails(
            Integer claimId,
            Integer userId
    ) {

        if (userId == null) {
            throw new RuntimeException("User ID is required.");
        }

        getActiveUserById(userId);

        Claim claim = getClaimById(claimId);

        String status = claim.getStatus();

        boolean available =
                "Approved".equalsIgnoreCase(status)
                        || "Awaiting Claimant Confirmation".equalsIgnoreCase(status)
                        || "Returned".equalsIgnoreCase(status);

        if (!available) {
            throw new RuntimeException(
                    "Handover details are available only after the claim is approved."
            );
        }

        FoundItem foundItem = claim.getFoundItem();

        if (foundItem == null) {
            throw new RuntimeException(
                    "The claim is not connected to a found item."
            );
        }

        AppUser claimant = claim.getUser();
        AppUser finder = foundItem.getUser();

        boolean isClaimant =
                claimant != null
                        && claimant.getUserId() != null
                        && claimant.getUserId().equals(userId);

        boolean isFinder =
                finder != null
                        && finder.getUserId() != null
                        && finder.getUserId().equals(userId);

        if (!isClaimant && !isFinder) {
            throw new RuntimeException(
                    "You are not authorized to view these handover details."
            );
        }

        return Map.ofEntries(
                Map.entry("claimId", claim.getClaimId()),
                Map.entry("foundItemId", foundItem.getFoundItemId()),
                Map.entry("itemName", foundItem.getItemName()),
                Map.entry(
                        "storageLocation",
                        valueOrEmpty(foundItem.getStorageLocation())
                ),
                Map.entry(
                        "finderName",
                        finder == null ? "Not available" : buildFullName(finder)
                ),
                Map.entry(
                        "finderEmail",
                        finder == null ? "" : valueOrEmpty(finder.getEmail())
                ),
                Map.entry(
                        "finderPhone",
                        finder == null ? "" : valueOrEmpty(finder.getPhoneNumber())
                ),
                Map.entry(
                        "claimantName",
                        valueOrEmpty(claim.getClaimantName())
                ),
                Map.entry(
                        "claimantEmail",
                        valueOrEmpty(claim.getClaimantEmail())
                ),
                Map.entry(
                        "claimantPhone",
                        valueOrEmpty(claim.getClaimantPhone())
                ),
                Map.entry("status", claim.getStatus()),
                Map.entry(
                        "finderConfirmed",
                        Boolean.TRUE.equals(claim.getFinderConfirmed())
                ),
                Map.entry(
                        "claimantConfirmed",
                        Boolean.TRUE.equals(claim.getClaimantConfirmed())
                )
        );
    }

    @Transactional
    public Claim confirmFinderHandover(Integer claimId, Integer userId) {

        if (userId == null) {
            throw new RuntimeException("User ID is required.");
        }

        getActiveUserById(userId);

        Claim claim = getClaimById(claimId);

        if (!"Approved".equalsIgnoreCase(claim.getStatus())) {
            throw new RuntimeException(
                    "The handover can be confirmed only for an approved claim."
            );
        }

        FoundItem foundItem = claim.getFoundItem();

        if (foundItem == null) {
            throw new RuntimeException(
                    "The claim is not connected to a found item."
            );
        }

        AppUser finder = foundItem.getUser();

        if (finder == null
                || finder.getUserId() == null
                || !finder.getUserId().equals(userId)) {

            throw new RuntimeException(
                    "Only the finder can confirm the item handover."
            );
        }

        if (Boolean.TRUE.equals(claim.getFinderConfirmed())) {
            throw new RuntimeException(
                    "The finder has already confirmed the handover."
            );
        }

        claim.setFinderConfirmed(true);
        claim.setFinderConfirmedAt(LocalDateTime.now());
        claim.setStatus("Awaiting Claimant Confirmation");

        Claim savedClaim = claimRepository.save(claim);

        AppUser claimant = claim.getUser();

        if (claimant != null && claimant.getUserId() != null) {

            notificationService.createCustomizedNotification(
                    claimant.getUserId(),
                    buildFullName(finder)
                            + " confirmed handing over \""
                            + foundItem.getItemName()
                            + "\". Please confirm that you received the item.",
                    "FINDER_CONFIRMED",
                    "/my-claims"
            );
        }

        return savedClaim;
    }

    @Transactional
    public Claim confirmClaimantReceipt(Integer claimId, Integer userId) {

        if (userId == null) {
            throw new RuntimeException("User ID is required.");
        }

        getActiveUserById(userId);

        Claim claim = getClaimById(claimId);

        AppUser claimant = claim.getUser();

        if (claimant == null
                || claimant.getUserId() == null
                || !claimant.getUserId().equals(userId)) {

            throw new RuntimeException(
                    "Only the approved claimant can confirm receiving the item."
            );
        }

        if (!"Awaiting Claimant Confirmation".equalsIgnoreCase(
                claim.getStatus()
        )) {
            throw new RuntimeException(
                    "The finder must confirm the handover before you can confirm receipt."
            );
        }

        if (!Boolean.TRUE.equals(claim.getFinderConfirmed())) {
            throw new RuntimeException(
                    "The finder has not confirmed the handover."
            );
        }

        if (Boolean.TRUE.equals(claim.getClaimantConfirmed())) {
            throw new RuntimeException(
                    "You have already confirmed receiving this item."
            );
        }

        claim.setClaimantConfirmed(true);
        claim.setClaimantConfirmedAt(LocalDateTime.now());

        claimRepository.save(claim);

        ReturnRecord returnRecord = new ReturnRecord();

        returnRecord.setClaim(claim);

        returnRecord.setHandoverLocation(
                claim.getFoundItem().getStorageLocation()
        );

        returnRecord.setRemarks(
                "Item return confirmed by the finder and claimant."
        );

        returnRecordService.createReturnRecord(returnRecord);

        return getClaimById(claimId);
    }

    @Transactional
    public void deleteClaim(Integer id) {

        Claim claim = getClaimById(id);

        if (!"Pending".equalsIgnoreCase(claim.getStatus())) {
            throw new RuntimeException(
                    "Only pending claims can be withdrawn."
            );
        }

        claimRepository.delete(claim);
    }

    private Claim approveClaim(Claim claim) {

        FoundItem foundItem = claim.getFoundItem();

        if (foundItem == null) {
            throw new RuntimeException(
                    "The claim is not connected to a found item."
            );
        }

        if (!"Available".equalsIgnoreCase(foundItem.getStatus())) {
            throw new RuntimeException(
                    "This found item is no longer available for approval."
            );
        }

        claim.setStatus("Approved");
        claim.setFinderConfirmed(false);
        claim.setClaimantConfirmed(false);
        claim.setFinderConfirmedAt(null);
        claim.setClaimantConfirmedAt(null);

        foundItem.setStatus("Claimed");

        Claim savedClaim = claimRepository.save(claim);

        foundItemRepository.save(foundItem);

        rejectOtherPendingClaims(claim, foundItem);

        AppUser claimant = claim.getUser();
        AppUser finder = foundItem.getUser();

        String finderName =
                finder == null ? "the finder" : buildFullName(finder);

        if (claimant != null && claimant.getUserId() != null) {

            notificationService.createCustomizedNotification(
                    claimant.getUserId(),
                    "Your claim for \""
                            + foundItem.getItemName()
                            + "\" was approved. "
                            + "The item was reported by "
                            + finderName
                            + ". Open My Claims to view the collection location.",
                    "CLAIM_APPROVED",
                    "/my-claims"
            );
        }

        if (finder != null && finder.getUserId() != null) {

            notificationService.createCustomizedNotification(
                    finder.getUserId(),
                    "The claim submitted by "
                            + claim.getClaimantName()
                            + " for \""
                            + foundItem.getItemName()
                            + "\" was approved. Open My Reports to manage the handover.",
                    "CLAIM_APPROVED",
                    "/my-reports"
            );
        }

        return savedClaim;
    }

    private Claim rejectClaim(Claim claim, boolean notifyFinder) {

        claim.setStatus("Rejected");

        Claim savedClaim = claimRepository.save(claim);

        FoundItem foundItem = claim.getFoundItem();
        AppUser claimant = claim.getUser();

        if (claimant != null
                && claimant.getUserId() != null
                && foundItem != null) {

            notificationService.createCustomizedNotification(
                    claimant.getUserId(),
                    "Your claim for \""
                            + foundItem.getItemName()
                            + "\" was rejected.",
                    "CLAIM_REJECTED",
                    "/my-claims"
            );
        }

        AppUser finder =
                foundItem == null ? null : foundItem.getUser();

        if (notifyFinder
                && finder != null
                && finder.getUserId() != null) {

            notificationService.createCustomizedNotification(
                    finder.getUserId(),
                    "The claim submitted by "
                            + claim.getClaimantName()
                            + " for \""
                            + foundItem.getItemName()
                            + "\" was rejected.",
                    "CLAIM_REJECTED",
                    "/my-reports"
            );
        }

        return savedClaim;
    }

    private void rejectOtherPendingClaims(
            Claim approvedClaim,
            FoundItem foundItem
    ) {

        List<Claim> pendingClaims =
                claimRepository.findByFoundItemFoundItemIdAndStatus(
                        foundItem.getFoundItemId(),
                        "Pending"
                );

        for (Claim pendingClaim : pendingClaims) {

            if (pendingClaim.getClaimId().equals(
                    approvedClaim.getClaimId()
            )) {
                continue;
            }

            pendingClaim.setStatus("Rejected");

            claimRepository.save(pendingClaim);

            AppUser rejectedClaimant = pendingClaim.getUser();

            if (rejectedClaimant != null
                    && rejectedClaimant.getUserId() != null) {

                notificationService.createCustomizedNotification(
                        rejectedClaimant.getUserId(),
                        "Your claim for \""
                                + foundItem.getItemName()
                                + "\" was closed because another claim was approved.",
                        "CLAIM_REJECTED",
                        "/my-claims"
                );
            }
        }
    }

    private AppUser getActiveUserById(Integer userId) {

        AppUser user =
                appUserRepository.findById(userId)
                        .orElseThrow(() ->
                                new RuntimeException("User not found.")
                        );

        ensureUserCanUseProtectedFeatures(user);

        return user;
    }

    private void ensureUserCanUseProtectedFeatures(AppUser user) {

        if (user == null) {
            throw new RuntimeException("User not found.");
        }

        String status = user.getStatus();

        if ("Suspended".equalsIgnoreCase(status)) {
            throw new RuntimeException(
                    "Your account has been suspended by an administrator. "
                            + "You cannot submit reports or claims at this time. "
                            + "Please contact the CampusFind administrator for assistance."
            );
        }

        if (!"Active".equalsIgnoreCase(status)) {
            throw new RuntimeException(
                    "Your account is inactive. Please reactivate your account "
                            + "or contact the CampusFind administrator."
            );
        }
    }

    private void validateCreateRequest(ClaimRequestDTO dto) {

        if (dto == null) {
            throw new RuntimeException(
                    "Claim information is required."
            );
        }

        if (dto.getClaimantName() == null
                || dto.getClaimantName().isBlank()) {
            throw new RuntimeException("Claimant name is required.");
        }

        if (dto.getClaimantEmail() == null
                || dto.getClaimantEmail().isBlank()) {
            throw new RuntimeException("Claimant email is required.");
        }

        if (dto.getProofDescription() == null
                || dto.getProofDescription().isBlank()) {

            throw new RuntimeException(
                    "Proof description is required."
            );
        }

        validateProofDescription(dto.getProofDescription().trim());

        if (dto.getUserId() == null) {
            throw new RuntimeException("User is required.");
        }

        if (dto.getFoundItemId() == null) {
            throw new RuntimeException("Found item is required.");
        }
    }

    private void validateProofDescription(String proofDescription) {

        if (proofDescription.length() < 50
                || proofDescription.length() > 500) {

            throw new RuntimeException(
                    "Proof description must contain between 50 and 500 characters."
            );
        }
    }

    private String normalizeAdminStatus(String status) {

        if ("Approved".equalsIgnoreCase(status)) {
            return "Approved";
        }

        if ("Rejected".equalsIgnoreCase(status)) {
            return "Rejected";
        }

        throw new RuntimeException(
                "An administrator can only approve or reject a pending claim."
        );
    }

    private String buildFullName(AppUser user) {

        if (user == null) {
            return "";
        }

        String firstName = valueOrEmpty(user.getFirstName());
        String lastName = valueOrEmpty(user.getLastName());

        return (firstName + " " + lastName).trim();
    }

    private String valueOrEmpty(String value) {
        return value == null ? "" : value;
    }
}


package com.campusfind.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusfind.entity.AppUser;
import com.campusfind.entity.Claim;
import com.campusfind.entity.FoundItem;
import com.campusfind.entity.LostItem;
import com.campusfind.entity.ReturnRecord;
import com.campusfind.repository.ClaimRepository;
import com.campusfind.repository.FoundItemRepository;
import com.campusfind.repository.LostItemRepository;
import com.campusfind.repository.ReturnRecordRepository;

@Service
public class ReturnRecordService {

    @Autowired
    private ReturnRecordRepository returnRecordRepository;

    @Autowired
    private ClaimRepository claimRepository;

    @Autowired
    private FoundItemRepository foundItemRepository;

    @Autowired
    private LostItemRepository lostItemRepository;

    @Autowired
    private NotificationService notificationService;

    @Transactional
    public ReturnRecord createReturnRecord(
            ReturnRecord returnRecord
    ) {

        if (
            returnRecord == null
                    || returnRecord.getClaim() == null
                    || returnRecord.getClaim().getClaimId() == null
        ) {
            throw new RuntimeException("Claim ID is required.");
        }

        Integer claimId = returnRecord.getClaim().getClaimId();

        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() ->
                        new RuntimeException("Claim not found.")
                );

        if (returnRecordRepository.existsByClaimClaimId(claimId)) {
            throw new RuntimeException(
                    "A return record already exists for this claim."
            );
        }

        if (
            !"Approved".equalsIgnoreCase(claim.getStatus())
                    && !"Awaiting Claimant Confirmation"
                            .equalsIgnoreCase(claim.getStatus())
        ) {
            throw new RuntimeException(
                    "This claim is not ready to be completed."
            );
        }

        if (!Boolean.TRUE.equals(claim.getFinderConfirmed())) {
            throw new RuntimeException(
                    "The finder has not confirmed the handover."
            );
        }

        if (!Boolean.TRUE.equals(claim.getClaimantConfirmed())) {
            throw new RuntimeException(
                    "The claimant has not confirmed receiving the item."
            );
        }

        FoundItem foundItem = claim.getFoundItem();

        if (foundItem == null) {
            throw new RuntimeException(
                    "The claim is not connected to a found item."
            );
        }

        if ("Returned".equalsIgnoreCase(foundItem.getStatus())) {
            throw new RuntimeException(
                    "This item has already been returned."
            );
        }

        AppUser claimant = claim.getUser();

        if (claimant == null) {
            throw new RuntimeException(
                    "The claimant could not be found."
            );
        }

        String receiverName = buildFullName(claimant);

        if (receiverName.isBlank()) {
            receiverName = claim.getClaimantName();
        }

        if (receiverName == null || receiverName.isBlank()) {
            receiverName = "Claimant";
        }

        String handoverLocation = returnRecord.getHandoverLocation();

        if (
            handoverLocation == null
                    || handoverLocation.isBlank()
        ) {
            handoverLocation = foundItem.getStorageLocation();
        }

        String remarks = returnRecord.getRemarks();

        returnRecord.setClaim(claim);
        returnRecord.setReturnDate(LocalDateTime.now());
        returnRecord.setReceiverName(receiverName.trim());

        returnRecord.setHandoverLocation(
                handoverLocation == null
                        || handoverLocation.isBlank()
                        ? null
                        : handoverLocation.trim()
        );

        returnRecord.setRemarks(
                remarks == null || remarks.isBlank()
                        ? "Item return confirmed by both the finder and claimant."
                        : remarks.trim()
        );

        ReturnRecord savedRecord =
                returnRecordRepository.save(returnRecord);

        // Update Claim status.
        claim.setStatus("Returned");

        // Update Found Item status.
        foundItem.setStatus("Returned");

        claimRepository.save(claim);
        foundItemRepository.save(foundItem);

        // Update the related Lost Item status.
        LostItem relatedLostItem = foundItem.getRelatedLostItem();

        if (relatedLostItem != null) {
            relatedLostItem.setStatus("Returned");
            lostItemRepository.save(relatedLostItem);
        }

        String itemName = foundItem.getItemName();

        AppUser finder = foundItem.getUser();

        String finderName = finder == null
                ? "The finder"
                : buildFullName(finder);

        if (finderName == null || finderName.isBlank()) {
            finderName = "The finder";
        }

        if (claimant.getUserId() != null) {
            notificationService.createCustomizedNotification(
                    claimant.getUserId(),
                    "The return of \"" + itemName
                            + "\" has been completed successfully. "
                            + finderName
                            + " confirmed the handover.",
                    "ITEM_RETURNED",
                    "/my-claims"
            );
        }

        if (finder != null && finder.getUserId() != null) {
            notificationService.createCustomizedNotification(
                    finder.getUserId(),
                    receiverName + " confirmed receiving \""
                            + itemName
                            + "\". The return has been completed successfully.",
                    "ITEM_RETURNED",
                    "/my-reports"
            );
        }

        return savedRecord;
    }

    public List<ReturnRecord> getAllReturnRecords() {
        return returnRecordRepository.findAll();
    }

    public ReturnRecord getReturnRecordById(Integer id) {

        if (id == null) {
            throw new RuntimeException(
                    "Return record ID is required."
            );
        }

        return returnRecordRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Return record not found.")
                );
    }

    public ReturnRecord getReturnRecordByClaimId(Integer claimId) {

        if (claimId == null) {
            throw new RuntimeException("Claim ID is required.");
        }

        return returnRecordRepository.findByClaimClaimId(claimId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Return record not found for this claim."
                        )
                );
    }

    @Transactional
    public ReturnRecord updateReturnRecord(
            Integer id,
            ReturnRecord updatedRecord
    ) {

        if (updatedRecord == null) {
            throw new RuntimeException(
                    "Updated return information is required."
            );
        }

        ReturnRecord record = getReturnRecordById(id);

        if (updatedRecord.getHandoverLocation() != null) {
            String location =
                    updatedRecord.getHandoverLocation().trim();

            record.setHandoverLocation(
                    location.isBlank() ? null : location
            );
        }

        if (updatedRecord.getRemarks() != null) {
            record.setRemarks(
                    updatedRecord.getRemarks().trim()
            );
        }

        return returnRecordRepository.save(record);
    }

    @Transactional
    public void deleteReturnRecord(Integer id) {

        ReturnRecord record = getReturnRecordById(id);

        Claim claim = record.getClaim();

        returnRecordRepository.delete(record);

        if (claim == null) {
            return;
        }

        claim.setStatus("Approved");
        claim.setFinderConfirmed(false);
        claim.setClaimantConfirmed(false);
        claim.setFinderConfirmedAt(null);
        claim.setClaimantConfirmedAt(null);

        claimRepository.save(claim);

        FoundItem foundItem = claim.getFoundItem();

        if (foundItem != null) {

            foundItem.setStatus("Claimed");

            foundItemRepository.save(foundItem);

            // Restore the related Lost Item status.
            LostItem relatedLostItem =
                    foundItem.getRelatedLostItem();

            if (relatedLostItem != null) {
                relatedLostItem.setStatus("Matched");
                lostItemRepository.save(relatedLostItem);
            }
        }
    }

    private String buildFullName(AppUser user) {

        if (user == null) {
            return "";
        }

        String firstName = user.getFirstName() == null
                ? ""
                : user.getFirstName().trim();

        String lastName = user.getLastName() == null
                ? ""
                : user.getLastName().trim();

        return (firstName + " " + lastName).trim();
    }
}

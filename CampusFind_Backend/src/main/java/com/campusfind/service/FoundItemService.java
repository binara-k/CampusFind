
package com.campusfind.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusfind.dto.FoundItemRequestDTO;
import com.campusfind.entity.AppUser;
import com.campusfind.entity.Category;
import com.campusfind.entity.FoundItem;
import com.campusfind.entity.LostItem;
import com.campusfind.repository.AppUserRepository;
import com.campusfind.repository.CategoryRepository;
import com.campusfind.repository.FoundItemRepository;
import com.campusfind.repository.LostItemRepository;

@Service
public class FoundItemService {

    @Autowired
    private FoundItemRepository foundItemRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private LostItemRepository lostItemRepository;

    @Autowired
    private NotificationService notificationService;


    // CREATE FOUND ITEM
    @Transactional
    public FoundItem createFoundItem(FoundItemRequestDTO dto) {

        validateCreateRequest(dto);

        AppUser user = appUserRepository.findById(dto.getUserId())
                .orElseThrow(() ->
                        new RuntimeException("User not found.")
                );

        ensureUserCanUseProtectedFeatures(user);

        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() ->
                        new RuntimeException("Category not found.")
                );

        FoundItem foundItem = new FoundItem();

        foundItem.setItemName(dto.getItemName().trim());
        foundItem.setDescription(dto.getDescription().trim());
        foundItem.setFoundDate(dto.getFoundDate());
        foundItem.setFoundTime(dto.getFoundTime());

        foundItem.setFoundLocation(
                dto.getFoundLocation().trim()
        );

        foundItem.setStorageLocation(
                dto.getStorageLocation() == null
                        || dto.getStorageLocation().isBlank()
                        ? null
                        : dto.getStorageLocation().trim()
        );

        foundItem.setImageUrl(dto.getImageUrl());
        foundItem.setUser(user);
        foundItem.setCategory(category);


        // LINK TO RELATED LOST ITEM
        LostItem relatedLostItem = null;

        if (dto.getLostItemId() != null) {

            relatedLostItem = lostItemRepository
                    .findById(dto.getLostItemId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Related lost item not found."
                            )
                    );

            String lostStatus = relatedLostItem.getStatus();

            if ("Returned".equalsIgnoreCase(lostStatus)) {
                throw new RuntimeException(
                        "This lost item has already been returned."
                );
            }

            if (
                    !"Lost".equalsIgnoreCase(lostStatus)
                            && !"Matched".equalsIgnoreCase(lostStatus)
            ) {
                throw new RuntimeException(
                        "This lost item cannot receive matching reports."
                );
            }

            foundItem.setRelatedLostItem(relatedLostItem);
        }

        foundItem.setReportDate(LocalDateTime.now());
        foundItem.setStatus("Available");


        // SAVE FOUND ITEM
        FoundItem savedFoundItem =
                foundItemRepository.save(foundItem);


        // UPDATE LOST ITEM STATUS AND SEND NOTIFICATION
        if (relatedLostItem != null) {

            if ("Lost".equalsIgnoreCase(relatedLostItem.getStatus())) {

                relatedLostItem.setStatus("Matched");

                lostItemRepository.save(relatedLostItem);
            }

            // Notify the original Lost Item reporter.
            AppUser lostItemReporter = relatedLostItem.getUser();

            if (
                    lostItemReporter != null
                            && lostItemReporter.getUserId() != null
                            && !lostItemReporter.getUserId()
                                    .equals(user.getUserId())
            ) {

                notificationService.createCustomizedNotification(
                        lostItemReporter.getUserId(),

                        "A found report has been submitted for your lost item \""
                                + relatedLostItem.getItemName()
                                + "\". Check the found item details.",

                        "MATCH_FOUND",

                        // Open the specific Found Item details page.
                        "/item/found/" + savedFoundItem.getFoundItemId()
                );
            }
        }

        return savedFoundItem;
    }


    // GET ALL FOUND ITEMS
    public List<FoundItem> getAllFoundItems() {
        return foundItemRepository.findAll();
    }


    // GET FOUND ITEM BY ID
    public FoundItem getFoundItemById(Integer id) {

        return foundItemRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Found item not found.")
                );
    }


    // GET FOUND ITEMS BY STATUS
    public List<FoundItem> getFoundItemsByStatus(String status) {
        return foundItemRepository.findByStatus(status);
    }


    // GET FOUND ITEMS BY USER
    public List<FoundItem> getFoundItemsByUser(Integer userId) {
        return foundItemRepository.findByUserUserId(userId);
    }


    // GET FOUND ITEMS BY CATEGORY
    public List<FoundItem> getFoundItemsByCategory(Integer categoryId) {
        return foundItemRepository.findByCategoryCategoryId(categoryId);
    }


    // UPDATE FOUND ITEM
    public FoundItem updateFoundItem(
            Integer id,
            FoundItem updatedFoundItem
    ) {

        FoundItem existingItem = getFoundItemById(id);

        if (!"Available".equalsIgnoreCase(existingItem.getStatus())) {
            throw new RuntimeException(
                    "This found-item report can no longer be edited."
            );
        }

        validateUpdateRequest(updatedFoundItem);

        Integer currentUserId =
                existingItem.getUser().getUserId();

        Integer requestUserId =
                updatedFoundItem.getUser().getUserId();

        if (!currentUserId.equals(requestUserId)) {
            throw new RuntimeException(
                    "You cannot edit another user's report."
            );
        }

        ensureUserCanUseProtectedFeatures(existingItem.getUser());

        Category category = categoryRepository
                .findById(
                        updatedFoundItem.getCategory().getCategoryId()
                )
                .orElseThrow(() ->
                        new RuntimeException("Category not found.")
                );

        existingItem.setItemName(
                updatedFoundItem.getItemName().trim()
        );

        existingItem.setDescription(
                updatedFoundItem.getDescription().trim()
        );

        existingItem.setFoundDate(
                updatedFoundItem.getFoundDate()
        );

        existingItem.setFoundTime(
                updatedFoundItem.getFoundTime()
        );

        existingItem.setFoundLocation(
                updatedFoundItem.getFoundLocation().trim()
        );

        existingItem.setStorageLocation(
                updatedFoundItem.getStorageLocation() == null
                        || updatedFoundItem.getStorageLocation().isBlank()
                        ? null
                        : updatedFoundItem.getStorageLocation().trim()
        );

        existingItem.setCategory(category);

        if (updatedFoundItem.getImageUrl() != null) {
            existingItem.setImageUrl(updatedFoundItem.getImageUrl());
        }

        return foundItemRepository.save(existingItem);
    }


    // DELETE FOUND ITEM
    public void deleteFoundItem(Integer id) {

        FoundItem foundItem = getFoundItemById(id);

        if (!"Available".equalsIgnoreCase(foundItem.getStatus())) {
            throw new RuntimeException(
                    "This found-item report can no longer be deleted."
            );
        }

        foundItemRepository.delete(foundItem);
    }


    // CHECK USER ACCOUNT STATUS
    private void ensureUserCanUseProtectedFeatures(AppUser user) {

        if (user == null) {
            throw new RuntimeException("User not found.");
        }

        String status = user.getStatus();

        if ("Suspended".equalsIgnoreCase(status)) {
            throw new RuntimeException(
                    "Your account has been suspended by an administrator. You cannot submit reports or claims at this time. Please contact the CampusFind administrator for assistance."
            );
        }

        if (!"Active".equalsIgnoreCase(status)) {
            throw new RuntimeException(
                    "Your account is inactive. Please reactivate your account or contact the CampusFind administrator."
            );
        }
    }


    // VALIDATE CREATE REQUEST
    private void validateCreateRequest(FoundItemRequestDTO dto) {

        if (dto == null) {
            throw new RuntimeException(
                    "Found item information is required."
            );
        }

        if (
                dto.getItemName() == null
                        || dto.getItemName().isBlank()
        ) {
            throw new RuntimeException("Item name is required.");
        }

        if (
                dto.getDescription() == null
                        || dto.getDescription().isBlank()
        ) {
            throw new RuntimeException("Description is required.");
        }

        if (dto.getFoundDate() == null) {
            throw new RuntimeException("Found date is required.");
        }

        if (
                dto.getFoundLocation() == null
                        || dto.getFoundLocation().isBlank()
        ) {
            throw new RuntimeException("Found location is required.");
        }

        if (dto.getUserId() == null) {
            throw new RuntimeException("User is required.");
        }

        if (dto.getCategoryId() == null) {
            throw new RuntimeException("Category is required.");
        }
    }


    // VALIDATE UPDATE REQUEST
    private void validateUpdateRequest(FoundItem updatedFoundItem) {

        if (updatedFoundItem == null) {
            throw new RuntimeException(
                    "Updated found item information is required."
            );
        }

        if (
                updatedFoundItem.getItemName() == null
                        || updatedFoundItem.getItemName().isBlank()
        ) {
            throw new RuntimeException("Item name is required.");
        }

        if (
                updatedFoundItem.getDescription() == null
                        || updatedFoundItem.getDescription().isBlank()
        ) {
            throw new RuntimeException("Description is required.");
        }

        if (updatedFoundItem.getFoundDate() == null) {
            throw new RuntimeException("Found date is required.");
        }

        if (
                updatedFoundItem.getFoundLocation() == null
                        || updatedFoundItem.getFoundLocation().isBlank()
        ) {
            throw new RuntimeException("Found location is required.");
        }

        if (
                updatedFoundItem.getUser() == null
                        || updatedFoundItem.getUser().getUserId() == null
        ) {
            throw new RuntimeException("User information is required.");
        }

        if (
                updatedFoundItem.getCategory() == null
                        || updatedFoundItem.getCategory().getCategoryId() == null
        ) {
            throw new RuntimeException("Category is required.");
        }
    }
}

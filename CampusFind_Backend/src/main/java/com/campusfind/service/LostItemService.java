package com.campusfind.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.campusfind.dto.LostItemRequestDTO;
import com.campusfind.entity.AppUser;
import com.campusfind.entity.Category;
import com.campusfind.entity.LostItem;
import com.campusfind.repository.AppUserRepository;
import com.campusfind.repository.CategoryRepository;
import com.campusfind.repository.LostItemRepository;

@Service
public class LostItemService {

    @Autowired
    private LostItemRepository lostItemRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private CategoryRepository categoryRepository;


    public LostItem createLostItem(
            LostItemRequestDTO dto
    ) {

        validateCreateRequest(dto);

        AppUser user =
                appUserRepository
                        .findById(dto.getUserId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "User not found."
                                )
                        );

        ensureUserCanUseProtectedFeatures(user);

        Category category =
                categoryRepository
                        .findById(dto.getCategoryId())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Category not found."
                                )
                        );

        LostItem lostItem =
                new LostItem();

        lostItem.setItemName(
                dto.getItemName().trim()
        );

        lostItem.setDescription(
                dto.getDescription().trim()
        );

        lostItem.setLostDate(
                dto.getLostDate()
        );

        lostItem.setLostLocation(
                dto.getLostLocation().trim()
        );

        lostItem.setImageUrl(
                dto.getImageUrl()
        );

        lostItem.setUser(user);

        lostItem.setCategory(category);

        // Store exact date and time
        lostItem.setReportDate(
                LocalDateTime.now()
        );

        lostItem.setStatus("Lost");

        return lostItemRepository.save(
                lostItem
        );
    }


    public List<LostItem> getAllLostItems() {

        return lostItemRepository.findAll();
    }


    public LostItem getLostItemById(
            Integer id
    ) {

        return lostItemRepository
                .findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Lost item not found."
                        )
                );
    }


    public List<LostItem> getLostItemsByStatus(
            String status
    ) {

        return lostItemRepository
                .findByStatus(status);
    }


    public List<LostItem> getLostItemsByUser(
            Integer userId
    ) {

        return lostItemRepository
                .findByUserUserId(userId);
    }


    public List<LostItem> getLostItemsByCategory(
            Integer categoryId
    ) {

        return lostItemRepository
                .findByCategoryCategoryId(
                        categoryId
                );
    }


    public LostItem updateLostItem(
            Integer id,
            LostItem updatedLostItem
    ) {

        LostItem existingItem =
                getLostItemById(id);

        if (
                !"Lost".equalsIgnoreCase(
                        existingItem.getStatus()
                )
        ) {

            throw new RuntimeException(
                    "This lost-item report can no longer be edited."
            );
        }

        validateUpdateRequest(
                updatedLostItem
        );

        Integer currentUserId =
                existingItem
                        .getUser()
                        .getUserId();

        Integer requestUserId =
                updatedLostItem
                        .getUser()
                        .getUserId();

        if (
                !currentUserId.equals(
                        requestUserId
                )
        ) {

            throw new RuntimeException(
                    "You cannot edit another user's report."
            );
        }

        ensureUserCanUseProtectedFeatures(
                existingItem.getUser()
        );

        Category category =
                categoryRepository
                        .findById(
                                updatedLostItem
                                        .getCategory()
                                        .getCategoryId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Category not found."
                                )
                        );

        existingItem.setItemName(
                updatedLostItem
                        .getItemName()
                        .trim()
        );

        existingItem.setDescription(
                updatedLostItem
                        .getDescription()
                        .trim()
        );

        existingItem.setLostDate(
                updatedLostItem
                        .getLostDate()
        );

        existingItem.setLostLocation(
                updatedLostItem
                        .getLostLocation()
                        .trim()
        );

        existingItem.setCategory(
                category
        );

        if (
                updatedLostItem.getImageUrl()
                        != null
        ) {

            existingItem.setImageUrl(
                    updatedLostItem
                            .getImageUrl()
            );
        }

        // IMPORTANT:
        // Do not change reportDate during update.
        // It represents the original report time.

        return lostItemRepository.save(
                existingItem
        );
    }


    public void deleteLostItem(
            Integer id
    ) {

        LostItem lostItem =
                getLostItemById(id);

        if (
                !"Lost".equalsIgnoreCase(
                        lostItem.getStatus()
                )
        ) {

            throw new RuntimeException(
                    "This lost-item report can no longer be deleted."
            );
        }

        lostItemRepository.delete(
                lostItem
        );
    }


    private void ensureUserCanUseProtectedFeatures(
            AppUser user
    ) {

        if (user == null) {

            throw new RuntimeException(
                    "User not found."
            );
        }

        String status =
                user.getStatus();

        if (
                "Suspended".equalsIgnoreCase(
                        status
                )
        ) {

            throw new RuntimeException(
                    "Your account has been suspended by an administrator. You cannot submit reports or claims at this time. Please contact the CampusFind administrator for assistance."
            );
        }

        if (
                !"Active".equalsIgnoreCase(
                        status
                )
        ) {

            throw new RuntimeException(
                    "Your account is inactive. Please reactivate your account or contact the CampusFind administrator."
            );
        }
    }


    private void validateCreateRequest(
            LostItemRequestDTO dto
    ) {

        if (dto == null) {

            throw new RuntimeException(
                    "Lost item information is required."
            );
        }

        if (
                dto.getItemName() == null ||
                dto.getItemName().isBlank()
        ) {

            throw new RuntimeException(
                    "Item name is required."
            );
        }

        if (
                dto.getDescription() == null ||
                dto.getDescription().isBlank()
        ) {

            throw new RuntimeException(
                    "Description is required."
            );
        }

        if (
                dto.getLostDate() == null
        ) {

            throw new RuntimeException(
                    "Lost date is required."
            );
        }

        if (
                dto.getLostLocation() == null ||
                dto.getLostLocation().isBlank()
        ) {

            throw new RuntimeException(
                    "Lost location is required."
            );
        }

        if (
                dto.getUserId() == null
        ) {

            throw new RuntimeException(
                    "User is required."
            );
        }

        if (
                dto.getCategoryId() == null
        ) {

            throw new RuntimeException(
                    "Category is required."
            );
        }
    }


    private void validateUpdateRequest(
            LostItem updatedLostItem
    ) {

        if (updatedLostItem == null) {

            throw new RuntimeException(
                    "Updated lost item information is required."
            );
        }

        if (
                updatedLostItem.getItemName() == null ||
                updatedLostItem
                        .getItemName()
                        .isBlank()
        ) {

            throw new RuntimeException(
                    "Item name is required."
            );
        }

        if (
                updatedLostItem.getDescription() == null ||
                updatedLostItem
                        .getDescription()
                        .isBlank()
        ) {

            throw new RuntimeException(
                    "Description is required."
            );
        }

        if (
                updatedLostItem.getLostDate()
                        == null
        ) {

            throw new RuntimeException(
                    "Lost date is required."
            );
        }

        if (
                updatedLostItem.getLostLocation()
                        == null ||
                updatedLostItem
                        .getLostLocation()
                        .isBlank()
        ) {

            throw new RuntimeException(
                    "Lost location is required."
            );
        }

        if (
                updatedLostItem.getUser() == null ||
                updatedLostItem
                        .getUser()
                        .getUserId() == null
        ) {

            throw new RuntimeException(
                    "User information is required."
            );
        }

        if (
                updatedLostItem.getCategory() == null ||
                updatedLostItem
                        .getCategory()
                        .getCategoryId() == null
        ) {

            throw new RuntimeException(
                    "Category is required."
            );
        }
    }
}
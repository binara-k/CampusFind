package com.campusfind.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.campusfind.dto.FoundItemRequestDTO;
import com.campusfind.dto.FoundItemResponseDTO;
import com.campusfind.entity.FoundItem;
import com.campusfind.service.FileStorageService;
import com.campusfind.service.FoundItemService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/found-items")
public class FoundItemController {

    @Autowired
    private FoundItemService foundItemService;

    @Autowired
    private FileStorageService fileStorageService;

    @PostMapping
    public ResponseEntity<FoundItemResponseDTO>
            createFoundItem(
                    @Valid
                    @RequestBody
                    FoundItemRequestDTO dto
            ) {

        FoundItem savedItem =
                foundItemService
                        .createFoundItem(dto);

        return ResponseEntity.ok(
                convertToPublicResponse(
                        savedItem
                )
        );
    }

    @PostMapping(
        value = "/with-image",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<FoundItemResponseDTO>
            createFoundItemWithImage(
                    @RequestParam("itemName")
                    String itemName,

                    @RequestParam("description")
                    String description,

                    @RequestParam("foundDate")
                    String foundDate,

                    @RequestParam("foundLocation")
                    String foundLocation,

                    @RequestParam("storageLocation")
                    String storageLocation,

                    @RequestParam("userId")
                    Integer userId,

                    @RequestParam("categoryId")
                    Integer categoryId,

                    @RequestParam(
                            value = "image",
                            required = false
                    )
                    MultipartFile image
            ) {

        FoundItemRequestDTO dto =
                new FoundItemRequestDTO();

        dto.setItemName(itemName);
        dto.setDescription(description);
        dto.setFoundDate(
                LocalDate.parse(foundDate)
        );
        dto.setFoundLocation(
                foundLocation
        );
        dto.setStorageLocation(
                storageLocation
        );
        dto.setUserId(userId);
        dto.setCategoryId(categoryId);

        if (
            image != null
                    && !image.isEmpty()
        ) {
            dto.setImageUrl(
                    fileStorageService
                            .saveImage(image)
            );
        }

        FoundItem savedItem =
                foundItemService
                        .createFoundItem(dto);

        return ResponseEntity.ok(
                convertToPublicResponse(
                        savedItem
                )
        );
    }

    @PostMapping(
        value = "/upload-image",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, String>>
            uploadFoundItemImage(
                    @RequestParam("image")
                    MultipartFile image
            ) {

        String imageUrl =
                fileStorageService
                        .saveImage(image);

        return ResponseEntity.ok(
                Map.of(
                        "imageUrl",
                        imageUrl
                )
        );
    }

    @GetMapping
    public ResponseEntity<List<FoundItemResponseDTO>>
            getAllFoundItems() {

        List<FoundItemResponseDTO> items =
                foundItemService
                        .getAllFoundItems()
                        .stream()
                        .map(
                                this::convertToPublicResponse
                        )
                        .toList();

        return ResponseEntity.ok(items);
    }

    @GetMapping("/{id}")
    public ResponseEntity<FoundItemResponseDTO>
            getFoundItemById(
                    @PathVariable Integer id
            ) {

        FoundItem foundItem =
                foundItemService
                        .getFoundItemById(id);

        return ResponseEntity.ok(
                convertToPublicResponse(
                        foundItem
                )
        );
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<FoundItemResponseDTO>>
            getFoundItemsByStatus(
                    @PathVariable String status
            ) {

        List<FoundItemResponseDTO> items =
                foundItemService
                        .getFoundItemsByStatus(
                                status
                        )
                        .stream()
                        .map(
                                this::convertToPublicResponse
                        )
                        .toList();

        return ResponseEntity.ok(items);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<FoundItemResponseDTO>>
            getFoundItemsByUser(
                    @PathVariable Integer userId
            ) {

        List<FoundItemResponseDTO> items =
                foundItemService
                        .getFoundItemsByUser(
                                userId
                        )
                        .stream()
                        .map(
                                this::convertToPublicResponse
                        )
                        .toList();

        return ResponseEntity.ok(items);
    }

    @GetMapping("/category/{categoryId}")
    public ResponseEntity<List<FoundItemResponseDTO>>
            getFoundItemsByCategory(
                    @PathVariable Integer categoryId
            ) {

        List<FoundItemResponseDTO> items =
                foundItemService
                        .getFoundItemsByCategory(
                                categoryId
                        )
                        .stream()
                        .map(
                                this::convertToPublicResponse
                        )
                        .toList();

        return ResponseEntity.ok(items);
    }

    @PutMapping("/{id}")
    public ResponseEntity<FoundItemResponseDTO>
            updateFoundItem(
                    @PathVariable Integer id,
                    @RequestBody
                    FoundItem foundItem
            ) {

        FoundItem updatedItem =
                foundItemService
                        .updateFoundItem(
                                id,
                                foundItem
                        );

        return ResponseEntity.ok(
                convertToPublicResponse(
                        updatedItem
                )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>>
            deleteFoundItem(
                    @PathVariable Integer id
            ) {

        foundItemService
                .deleteFoundItem(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Found item deleted successfully."
                )
        );
    }

    private FoundItemResponseDTO
            convertToPublicResponse(
                    FoundItem foundItem
            ) {

        FoundItemResponseDTO dto =
                new FoundItemResponseDTO();

        dto.setFoundItemId(
                foundItem.getFoundItemId()
        );

        if (foundItem.getUser() != null) {
            dto.setUserId(
                foundItem.getUser().getUserId()
            );
        }

        dto.setItemName(
                foundItem.getItemName()
        );

        dto.setDescription(
                foundItem.getDescription()
        );

        dto.setFoundDate(
                foundItem.getFoundDate()
        );

        dto.setFoundLocation(
                foundItem.getFoundLocation()
        );

        dto.setReportDate(
                foundItem.getReportDate()
        );

        dto.setStatus(
                foundItem.getStatus()
        );

        dto.setImageUrl(
                foundItem.getImageUrl()
        );

        dto.setStorageLocation(null);

        if (
            foundItem.getCategory() != null
        ) {
            dto.setCategoryName(
                    foundItem
                            .getCategory()
                            .getCategoryName()
            );
        }

        if (
            foundItem.getUser() != null
        ) {
            String finderName =
                    (
                        foundItem
                                .getUser()
                                .getFirstName()
                        + " "
                        + foundItem
                                .getUser()
                                .getLastName()
                    ).trim();

            dto.setFinderName(
                    finderName
            );
        }

        return dto;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>>
            handleValidationException(
                    MethodArgumentNotValidException exception
            ) {

        String message =
                exception
                        .getBindingResult()
                        .getFieldErrors()
                        .stream()
                        .findFirst()
                        .map(fieldError ->
                                fieldError.getDefaultMessage()
                        )
                        .orElse(
                                "Please check the submitted information."
                        );

        return ResponseEntity
                .badRequest()
                .body(
                        Map.of(
                                "message",
                                message
                        )
                );
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>>
            handleRuntimeException(
                    RuntimeException exception
            ) {

        String message =
                exception.getMessage();

        if (
            message == null
                    || message.isBlank()
        ) {
            message =
                    "An unexpected error occurred.";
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
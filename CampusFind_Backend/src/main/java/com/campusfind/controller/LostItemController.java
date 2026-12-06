package com.campusfind.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.CrossOrigin;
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
import org.springframework.web.multipart.MultipartFile;

import com.campusfind.dto.LostItemRequestDTO;
import com.campusfind.entity.LostItem;
import com.campusfind.service.FileStorageService;
import com.campusfind.service.LostItemService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/lost-items")
@CrossOrigin(origins = "http://localhost:4200")
public class LostItemController {

    @Autowired
    private LostItemService lostItemService;

    @Autowired
    private FileStorageService fileStorageService;

    @PostMapping
    public ResponseEntity<LostItem> createLostItem(
            @Valid
            @RequestBody
            LostItemRequestDTO dto
    ) {

        return ResponseEntity.ok(
                lostItemService.createLostItem(dto)
        );
    }

    @PostMapping(
            value = "/with-image",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<LostItem>
            createLostItemWithImage(
                    @RequestParam("itemName")
                    String itemName,

                    @RequestParam("description")
                    String description,

                    @RequestParam("lostDate")
                    String lostDate,

                    @RequestParam("lostLocation")
                    String lostLocation,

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

        LostItemRequestDTO dto =
                new LostItemRequestDTO();

        dto.setItemName(itemName);
        dto.setDescription(description);

        dto.setLostDate(
                LocalDate.parse(lostDate)
        );

        dto.setLostLocation(
                lostLocation
        );

        dto.setUserId(userId);
        dto.setCategoryId(categoryId);

        if (
                image != null
                        && !image.isEmpty()
        ) {

            String imageUrl =
                    fileStorageService
                            .saveImage(image);

            dto.setImageUrl(imageUrl);
        }

        return ResponseEntity.ok(
                lostItemService
                        .createLostItem(dto)
        );
    }

    @PostMapping(
            value = "/upload-image",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, String>>
            uploadLostItemImage(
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
    public ResponseEntity<List<LostItem>>
            getAllLostItems() {

        return ResponseEntity.ok(
                lostItemService
                        .getAllLostItems()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<LostItem>
            getLostItemById(
                    @PathVariable Integer id
            ) {

        return ResponseEntity.ok(
                lostItemService
                        .getLostItemById(id)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<LostItem>
            updateLostItem(
                    @PathVariable Integer id,
                    @RequestBody LostItem lostItem
            ) {

        return ResponseEntity.ok(
                lostItemService
                        .updateLostItem(
                                id,
                                lostItem
                        )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>>
            deleteLostItem(
                    @PathVariable Integer id
            ) {

        lostItemService.deleteLostItem(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Lost item deleted successfully."
                )
        );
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

package com.campusfind.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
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

import com.campusfind.dto.ChangePasswordDTO;
import com.campusfind.dto.LoginRequestDTO;
import com.campusfind.dto.ProfileImageResponseDTO;
import com.campusfind.dto.RegisterUserDTO;
import com.campusfind.dto.UpdateProfileDTO;
import com.campusfind.dto.UserResponseDTO;
import com.campusfind.service.AppUserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class AppUserController {

    private static final long MAX_PROFILE_IMAGE_SIZE =
            5 * 1024 * 1024;

    private static final Path PROFILE_UPLOAD_DIRECTORY =
            Paths.get(
                    "uploads",
                    "profiles"
            )
            .toAbsolutePath()
            .normalize();

    @Autowired
    private AppUserService appUserService;

    /*
     * Register a new Student or Staff user.
     */
    @PostMapping("/register")
    public ResponseEntity<UserResponseDTO> registerUser(
            @Valid
            @RequestBody RegisterUserDTO registerDTO
    ) {

        UserResponseDTO registeredUser =
                appUserService.registerUser(
                        registerDTO
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(registeredUser);
    }

    /*
     * Login using email and password.
     */
    @PostMapping("/login")
    public ResponseEntity<UserResponseDTO> loginUser(
            @Valid
            @RequestBody LoginRequestDTO loginDTO
    ) {

        UserResponseDTO loggedInUser =
                appUserService.loginUser(
                        loginDTO
                );

        return ResponseEntity.ok(
                loggedInUser
        );
    }

    /*
     * Get all users.
     */
    @GetMapping
    public ResponseEntity<List<UserResponseDTO>>
            getAllUsers() {

        return ResponseEntity.ok(
                appUserService.getAllUsers()
        );
    }

    /*
     * Get one user by user ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO>
            getUserById(
                    @PathVariable Integer id
            ) {

        return ResponseEntity.ok(
                appUserService.getUserById(id)
        );
    }

    /*
     * Update editable profile information.
     *
     * Editable:
     * - First name
     * - Last name
     * - Email
     * - Phone number
     */
    @PutMapping("/{id}/profile")
    public ResponseEntity<UserResponseDTO>
            updateProfile(
                    @PathVariable Integer id,
                    @Valid
                    @RequestBody
                    UpdateProfileDTO updateProfileDTO
            ) {

        UserResponseDTO updatedUser =
                appUserService.updateProfile(
                        id,
                        updateProfileDTO
                );

        return ResponseEntity.ok(
                updatedUser
        );
    }

    /*
     * Change the user's password.
     */
    @PutMapping("/{id}/password")
    public ResponseEntity<Map<String, String>>
            changePassword(
                    @PathVariable Integer id,
                    @Valid
                    @RequestBody
                    ChangePasswordDTO changePasswordDTO
            ) {

        appUserService.changePassword(
                id,
                changePasswordDTO
        );

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Password changed successfully."
                )
        );
    }

    /*
     * Upload or replace a profile image.
     *
     * The multipart field name must be:
     * image
     */
    @PostMapping(
        value = "/{id}/profile-image",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ProfileImageResponseDTO>
            uploadProfileImage(
                    @PathVariable Integer id,
                    @RequestParam("image")
                    MultipartFile image
            ) {

        validateProfileImage(image);

        /*
         * This also verifies that the user exists
         * and retrieves the previous profile image.
         */
        UserResponseDTO currentUser =
                appUserService.getUserById(id);

        String oldProfileImageUrl =
                currentUser.getProfileImageUrl();

        Path newImagePath = null;

        try {
            Files.createDirectories(
                    PROFILE_UPLOAD_DIRECTORY
            );

            String originalFilename =
                    image.getOriginalFilename();

            if (
                originalFilename == null
                        || originalFilename.isBlank()
            ) {
                originalFilename =
                        "profile-image";
            }

            originalFilename =
                    StringUtils.cleanPath(
                            originalFilename
                    );

            String extension =
                    getFileExtension(
                            originalFilename
                    )
                    .toLowerCase();

            String generatedFilename =
                    "user-"
                            + id
                            + "-"
                            + UUID.randomUUID()
                            + extension;

            newImagePath =
                    PROFILE_UPLOAD_DIRECTORY
                            .resolve(generatedFilename)
                            .normalize();

            /*
             * Prevents path traversal outside
             * uploads/profiles.
             */
            if (
                !newImagePath.startsWith(
                        PROFILE_UPLOAD_DIRECTORY
                )
            ) {
                throw new RuntimeException(
                        "Invalid profile image path."
                );
            }

            Files.copy(
                    image.getInputStream(),
                    newImagePath,
                    StandardCopyOption.REPLACE_EXISTING
            );

            String profileImageUrl =
                    "/uploads/profiles/"
                            + generatedFilename;

            UserResponseDTO updatedUser =
                    appUserService.updateProfileImage(
                            id,
                            profileImageUrl
                    );

            /*
             * Delete the previous image only after
             * the new image URL is saved successfully.
             */
            if (
                oldProfileImageUrl != null
                        && !oldProfileImageUrl.isBlank()
                        && !oldProfileImageUrl.equals(
                                profileImageUrl
                        )
            ) {
                deleteExistingProfileImage(
                        oldProfileImageUrl
                );
            }

            ProfileImageResponseDTO response =
                    new ProfileImageResponseDTO(
                            updatedUser.getUserId(),
                            updatedUser
                                    .getProfileImageUrl(),
                            "Profile image uploaded successfully."
                    );

            return ResponseEntity.ok(response);

        } catch (IOException exception) {

            deleteFileIfExists(newImagePath);

            throw new RuntimeException(
                    "Failed to upload the profile image."
            );

        } catch (RuntimeException exception) {

            /*
             * Delete the newly uploaded file if saving
             * its URL in the database fails.
             */
            deleteFileIfExists(newImagePath);

            throw exception;
        }
    }

    /*
     * Remove the user's current profile image.
     */
    @DeleteMapping("/{id}/profile-image")
    public ResponseEntity<ProfileImageResponseDTO>
            removeProfileImage(
                    @PathVariable Integer id
            ) {

        UserResponseDTO currentUser =
                appUserService.getUserById(id);

        String currentImageUrl =
                currentUser.getProfileImageUrl();

        UserResponseDTO updatedUser =
                appUserService.removeProfileImage(id);

        deleteExistingProfileImage(
                currentImageUrl
        );

        ProfileImageResponseDTO response =
                new ProfileImageResponseDTO(
                        updatedUser.getUserId(),
                        updatedUser
                                .getProfileImageUrl(),
                        "Profile image removed successfully."
                );

        return ResponseEntity.ok(response);
    }

    /*
     * Deactivate an account.
     */
    @PutMapping("/{id}/deactivate")
    public ResponseEntity<UserResponseDTO>
            deactivateAccount(
                    @PathVariable Integer id
            ) {

        UserResponseDTO updatedUser =
                appUserService.deactivateAccount(id);

        return ResponseEntity.ok(
                updatedUser
        );
    }

    /*
     * Reactivate an account.
     */
    @PutMapping("/{id}/activate")
    public ResponseEntity<UserResponseDTO>
            activateAccount(
                    @PathVariable Integer id
            ) {

        UserResponseDTO updatedUser =
                appUserService.activateAccount(id);

        return ResponseEntity.ok(
                updatedUser
        );
    }

    /*
     * Suspend a Student or Staff account.
     */
    @PutMapping("/{id}/suspend")
    public ResponseEntity<UserResponseDTO>
            suspendAccount(
                    @PathVariable Integer id
            ) {

        UserResponseDTO updatedUser =
                appUserService.suspendAccount(id);

        return ResponseEntity.ok(
                updatedUser
        );
    }

    /*
     * Permanently delete a user.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>>
            deleteUser(
                    @PathVariable Integer id
            ) {

        UserResponseDTO user =
                appUserService.getUserById(id);

        String profileImageUrl =
                user.getProfileImageUrl();

        appUserService.deleteUser(id);

        deleteExistingProfileImage(
                profileImageUrl
        );

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "User deleted successfully."
                )
        );
    }

    /*
     * Validate the uploaded profile image.
     */
    private void validateProfileImage(
            MultipartFile image
    ) {

        if (
            image == null
                    || image.isEmpty()
        ) {
            throw new RuntimeException(
                    "Please select a profile image."
            );
        }

        if (
            image.getSize()
                    > MAX_PROFILE_IMAGE_SIZE
        ) {
            throw new RuntimeException(
                    "Profile image must be smaller than 5 MB."
            );
        }

        String contentType =
                image.getContentType();

        boolean allowedContentType =
                MediaType.IMAGE_JPEG_VALUE
                        .equalsIgnoreCase(contentType)
                || MediaType.IMAGE_PNG_VALUE
                        .equalsIgnoreCase(contentType)
                || "image/webp"
                        .equalsIgnoreCase(contentType);

        if (!allowedContentType) {
            throw new RuntimeException(
                    "Only JPG, JPEG, PNG and WEBP images are allowed."
            );
        }

        String originalFilename =
                image.getOriginalFilename();

        if (
            originalFilename == null
                    || originalFilename.isBlank()
        ) {
            throw new RuntimeException(
                    "The selected image does not have a valid filename."
            );
        }

        String extension =
                getFileExtension(
                        originalFilename
                )
                .toLowerCase();

        boolean allowedExtension =
                extension.equals(".jpg")
                || extension.equals(".jpeg")
                || extension.equals(".png")
                || extension.equals(".webp");

        if (!allowedExtension) {
            throw new RuntimeException(
                    "The selected file has an unsupported image extension."
            );
        }
    }

    /*
     * Get a file extension such as:
     * .jpg, .png or .webp
     */
    private String getFileExtension(
            String filename
    ) {

        int lastDotIndex =
                filename.lastIndexOf('.');

        if (
            lastDotIndex < 0
                    || lastDotIndex
                            == filename.length() - 1
        ) {
            return "";
        }

        return filename.substring(
                lastDotIndex
        );
    }

    /*
     * Delete an old profile image using its stored URL.
     */
    private void deleteExistingProfileImage(
            String profileImageUrl
    ) {

        if (
            profileImageUrl == null
                    || profileImageUrl.isBlank()
        ) {
            return;
        }

        try {
            String filename =
                    Paths.get(profileImageUrl)
                            .getFileName()
                            .toString();

            Path imagePath =
                    PROFILE_UPLOAD_DIRECTORY
                            .resolve(filename)
                            .normalize();

            if (
                imagePath.startsWith(
                        PROFILE_UPLOAD_DIRECTORY
                )
            ) {
                Files.deleteIfExists(
                        imagePath
                );
            }

        } catch (
            IOException
            | RuntimeException ignored
        ) {
            /*
             * The database action should still succeed
             * if an old image file cannot be deleted.
             */
        }
    }

    /*
     * Delete a newly created file if a later
     * operation fails.
     */
    private void deleteFileIfExists(
            Path filePath
    ) {

        if (filePath == null) {
            return;
        }

        try {
            if (
                filePath.startsWith(
                        PROFILE_UPLOAD_DIRECTORY
                )
            ) {
                Files.deleteIfExists(
                        filePath
                );
            }
        } catch (IOException ignored) {
            /*
             * No further action is required.
             */
        }
    }

    /*
     * Return readable error messages to Angular.
     */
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
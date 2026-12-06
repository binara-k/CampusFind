package com.campusfind.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final Path uploadPath;

    public FileStorageService(
            @Value("${file.upload-dir}") String uploadDirectory) {

        this.uploadPath = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        try {
            Files.createDirectories(this.uploadPath);
        } catch (IOException exception) {
            throw new RuntimeException(
                    "Could not create the upload folder.",
                    exception
            );
        }
    }

    public String saveImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Please select an image.");
        }

        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            throw new RuntimeException(
                    "Only JPG, PNG and WEBP images are allowed."
            );
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new RuntimeException("Invalid image filename.");
        }

        String extension = getExtension(originalName);
        String newFilename = UUID.randomUUID() + extension;

        try {
            Path destination = uploadPath.resolve(newFilename).normalize();

            if (!destination.getParent().equals(uploadPath)) {
                throw new RuntimeException("Invalid file path.");
            }

            Files.copy(
                    file.getInputStream(),
                    destination,
                    StandardCopyOption.REPLACE_EXISTING
            );

            return "/uploads/" + newFilename;

        } catch (IOException exception) {
            throw new RuntimeException(
                    "Could not save the image.",
                    exception
            );
        }
    }

    private String getExtension(String filename) {

        int dotPosition = filename.lastIndexOf(".");

        if (dotPosition < 0) {
            throw new RuntimeException(
                    "The image must have a valid extension."
            );
        }

        return filename.substring(dotPosition).toLowerCase();
    }
}
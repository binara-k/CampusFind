package com.campusfind.service;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.campusfind.dto.ChangePasswordDTO;
import com.campusfind.dto.LoginRequestDTO;
import com.campusfind.dto.RegisterUserDTO;
import com.campusfind.dto.UpdateProfileDTO;
import com.campusfind.dto.UserResponseDTO;
import com.campusfind.entity.AppUser;
import com.campusfind.repository.AppUserRepository;

@Service
public class AppUserService {

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // REGISTER USER
    public UserResponseDTO registerUser(RegisterUserDTO registerDTO) {

        validateRegistration(registerDTO);

        String email = normalizeEmail(registerDTO.getEmail());

        if (appUserRepository.existsByEmailIgnoreCase(email)) {
            throw new RuntimeException(
                "An account already exists with this email."
            );
        }

        AppUser user = new AppUser();

        user.setFirstName(registerDTO.getFirstName().trim());
        user.setLastName(registerDTO.getLastName().trim());
        user.setEmail(email);

        user.setPhoneNumber(
            normalizePhoneNumber(registerDTO.getPhoneNumber())
        );

        // Store the password as a BCrypt hash.
        user.setPassword(
            passwordEncoder.encode(registerDTO.getPassword())
        );

        String selectedRole = registerDTO.getRole();

        if (selectedRole != null
                && selectedRole.equalsIgnoreCase("Staff")) {
            user.setRole("Staff");
        } else {
            user.setRole("Student");
        }

        user.setStatus("Active");

        AppUser savedUser = appUserRepository.save(user);

        return convertToResponseDTO(savedUser);
    }

    // LOGIN USER
    public UserResponseDTO loginUser(LoginRequestDTO loginDTO) {

        validateLogin(loginDTO);

        String email = normalizeEmail(loginDTO.getEmail());

        AppUser user = appUserRepository
            .findByEmailIgnoreCase(email)
            .orElseThrow(() ->
                new RuntimeException("Invalid email or password.")
            );

        String storedPassword = user.getPassword();
        String enteredPassword = loginDTO.getPassword();

        boolean passwordIsCorrect =
            passwordMatches(enteredPassword, storedPassword);

        if (!passwordIsCorrect) {
            throw new RuntimeException("Invalid email or password.");
        }

        // Convert an existing plain-text sample password to BCrypt
        // after the account successfully logs in.
        if (!isBcryptHash(storedPassword)) {
            user.setPassword(passwordEncoder.encode(enteredPassword));
            user = appUserRepository.save(user);
        }

        if ("Suspended".equalsIgnoreCase(user.getStatus())) {
            throw new RuntimeException(
                "Your account has been suspended by an administrator. "
                + "You cannot submit reports or claims at this time. "
                + "Please contact the CampusFind administrator for assistance."
            );
        }

        if (!"Active".equalsIgnoreCase(user.getStatus())) {
            throw new RuntimeException(
                "Your account is inactive. Please reactivate your account "
                + "or contact the CampusFind administrator."
            );
        }

        return convertToResponseDTO(user);
    }

    // GET ALL USERS
    public List<UserResponseDTO> getAllUsers() {

        return appUserRepository.findAll()
            .stream()
            .map(this::convertToResponseDTO)
            .toList();
    }

    // GET USER BY ID
    public UserResponseDTO getUserById(Integer userId) {

        AppUser user = findUserEntityById(userId);

        return convertToResponseDTO(user);
    }

    // UPDATE PROFILE
    public UserResponseDTO updateProfile(
            Integer userId,
            UpdateProfileDTO updateDTO) {

        validateProfileUpdate(updateDTO);

        AppUser user = findUserEntityById(userId);

        String email = normalizeEmail(updateDTO.getEmail());

        boolean emailUsedByAnotherUser =
            appUserRepository.existsByEmailIgnoreCaseAndUserIdNot(
                email,
                userId
            );

        if (emailUsedByAnotherUser) {
            throw new RuntimeException(
                "Another account already uses this email."
            );
        }

        user.setFirstName(updateDTO.getFirstName().trim());
        user.setLastName(updateDTO.getLastName().trim());
        user.setEmail(email);

        user.setPhoneNumber(
            normalizePhoneNumber(updateDTO.getPhoneNumber())
        );

        AppUser updatedUser = appUserRepository.save(user);

        return convertToResponseDTO(updatedUser);
    }

    // UPDATE PROFILE IMAGE
    public UserResponseDTO updateProfileImage(
            Integer userId,
            String profileImageUrl) {

        AppUser user = findUserEntityById(userId);

        if (profileImageUrl == null || profileImageUrl.isBlank()) {
            throw new RuntimeException("Profile image URL is required.");
        }

        user.setProfileImageUrl(profileImageUrl.trim());

        AppUser updatedUser = appUserRepository.save(user);

        return convertToResponseDTO(updatedUser);
    }

    // REMOVE PROFILE IMAGE
    public UserResponseDTO removeProfileImage(Integer userId) {

        AppUser user = findUserEntityById(userId);

        user.setProfileImageUrl(null);

        AppUser updatedUser = appUserRepository.save(user);

        return convertToResponseDTO(updatedUser);
    }

    // CHANGE PASSWORD
    public void changePassword(
            Integer userId,
            ChangePasswordDTO passwordDTO) {

        validatePasswordChange(passwordDTO);

        AppUser user = findUserEntityById(userId);

        // Check the current password.
        if (!passwordMatches(
                passwordDTO.getCurrentPassword(),
                user.getPassword())) {

            throw new RuntimeException(
                "Current password is incorrect."
            );
        }

        // Prevent using the same password again.
        if (passwordMatches(
                passwordDTO.getNewPassword(),
                user.getPassword())) {

            throw new RuntimeException(
                "New password must be different from the current password."
            );
        }

        // Check confirmation.
        if (!passwordDTO.getNewPassword().equals(
                passwordDTO.getConfirmPassword())) {

            throw new RuntimeException(
                "New password and confirm password do not match."
            );
        }

        // Save the new password as a BCrypt hash.
        user.setPassword(
            passwordEncoder.encode(passwordDTO.getNewPassword())
        );

        appUserRepository.save(user);
    }

    // DEACTIVATE ACCOUNT
    public UserResponseDTO deactivateAccount(Integer userId) {

        AppUser user = findUserEntityById(userId);

        if ("Admin".equalsIgnoreCase(user.getRole())) {
            throw new RuntimeException(
                "An administrator account cannot be deactivated from the settings page."
            );
        }

        user.setStatus("Inactive");

        AppUser updatedUser = appUserRepository.save(user);

        return convertToResponseDTO(updatedUser);
    }

    // ACTIVATE ACCOUNT
    public UserResponseDTO activateAccount(Integer userId) {

        AppUser user = findUserEntityById(userId);

        user.setStatus("Active");

        AppUser updatedUser = appUserRepository.save(user);

        return convertToResponseDTO(updatedUser);
    }

    // SUSPEND ACCOUNT
    public UserResponseDTO suspendAccount(Integer userId) {

        AppUser user = findUserEntityById(userId);

        if ("Admin".equalsIgnoreCase(user.getRole())) {
            throw new RuntimeException(
                "An administrator account cannot be suspended."
            );
        }

        if ("Suspended".equalsIgnoreCase(user.getStatus())) {
            throw new RuntimeException(
                "This account is already suspended."
            );
        }

        user.setStatus("Suspended");

        AppUser updatedUser = appUserRepository.save(user);

        return convertToResponseDTO(updatedUser);
    }

    // DELETE USER
    public void deleteUser(Integer userId) {

        AppUser user = findUserEntityById(userId);

        appUserRepository.delete(user);
    }

    // FIND USER ENTITY
    private AppUser findUserEntityById(Integer userId) {

        if (userId == null) {
            throw new RuntimeException("User ID is required.");
        }

        return appUserRepository.findById(userId)
            .orElseThrow(() ->
                new RuntimeException("User not found.")
            );
    }

    // REGISTRATION VALIDATION
    private void validateRegistration(RegisterUserDTO dto) {

        if (dto == null) {
            throw new RuntimeException(
                "Registration information is required."
            );
        }

        validateName(dto.getFirstName(), "First name");
        validateName(dto.getLastName(), "Last name");
        validateEmail(dto.getEmail());
        validatePhoneNumber(dto.getPhoneNumber());

        if (!isStrongPassword(dto.getPassword())) {
            throw new RuntimeException(
                "Password must contain 8 to 64 characters, "
                + "including uppercase, lowercase, number and special character."
            );
        }

        if (dto.getRole() != null
                && !dto.getRole().isBlank()
                && !dto.getRole().equalsIgnoreCase("Student")
                && !dto.getRole().equalsIgnoreCase("Staff")) {

            throw new RuntimeException(
                "Role must be Student or Staff."
            );
        }
    }

    // LOGIN VALIDATION
    private void validateLogin(LoginRequestDTO dto) {

        if (dto == null) {
            throw new RuntimeException("Login information is required.");
        }

        if (dto.getEmail() == null || dto.getEmail().isBlank()) {
            throw new RuntimeException("Email is required.");
        }

        if (dto.getPassword() == null || dto.getPassword().isBlank()) {
            throw new RuntimeException("Password is required.");
        }
    }

    // PROFILE VALIDATION
    private void validateProfileUpdate(UpdateProfileDTO dto) {

        if (dto == null) {
            throw new RuntimeException("Profile information is required.");
        }

        validateName(dto.getFirstName(), "First name");
        validateName(dto.getLastName(), "Last name");
        validateEmail(dto.getEmail());
        validatePhoneNumber(dto.getPhoneNumber());
    }

    // PASSWORD CHANGE VALIDATION
    private void validatePasswordChange(ChangePasswordDTO dto) {

        if (dto == null) {
            throw new RuntimeException(
                "Password information is required."
            );
        }

        if (dto.getCurrentPassword() == null
                || dto.getCurrentPassword().isBlank()) {

            throw new RuntimeException(
                "Current password is required."
            );
        }

        if (!isStrongPassword(dto.getNewPassword())) {
            throw new RuntimeException(
                "New password must contain 8 to 64 characters, "
                + "including uppercase, lowercase, number and special character."
            );
        }

        if (dto.getConfirmPassword() == null
                || dto.getConfirmPassword().isBlank()) {

            throw new RuntimeException(
                "Confirm password is required."
            );
        }
    }

    // NAME VALIDATION
    private void validateName(String value, String fieldName) {

        if (value == null || value.isBlank()) {
            throw new RuntimeException(fieldName + " is required.");
        }

        if (value.trim().length() > 50) {
            throw new RuntimeException(
                fieldName + " cannot exceed 50 characters."
            );
        }
    }

    // EMAIL VALIDATION
    private void validateEmail(String email) {

        if (email == null || email.isBlank()) {
            throw new RuntimeException("Email is required.");
        }

        String normalizedEmail = email.trim();

        if (normalizedEmail.length() > 100) {
            throw new RuntimeException(
                "Email cannot exceed 100 characters."
            );
        }

        if (!normalizedEmail.matches(
                "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {

            throw new RuntimeException(
                "Please enter a valid email address."
            );
        }
    }

    // PHONE NUMBER VALIDATION
    private void validatePhoneNumber(String phoneNumber) {

        if (phoneNumber == null || phoneNumber.isBlank()) {
            throw new RuntimeException("Phone number is required.");
        }

        String normalizedPhone = phoneNumber.trim();

        if (!normalizedPhone.matches("^[0-9+\\-\\s]{9,15}$")) {
            throw new RuntimeException(
                "Phone number must contain 9 to 15 valid characters."
            );
        }
    }

    // STRONG PASSWORD VALIDATION
    private boolean isStrongPassword(String password) {

        if (password == null) {
            return false;
        }

        if (password.length() < 8 || password.length() > 64) {
            return false;
        }

        // BCrypt supports a maximum of 72 UTF-8 bytes.
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            return false;
        }

        return password.matches(
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,64}$"
        );
    }

    // CHECK WHETHER PASSWORD IS A BCRYPT HASH
    private boolean isBcryptHash(String password) {

        return password != null
            && (
                password.startsWith("$2a$")
                || password.startsWith("$2b$")
                || password.startsWith("$2y$")
            );
    }

    // CHECK PASSWORD AGAINST STORED VALUE
    private boolean passwordMatches(
            String rawPassword,
            String storedPassword) {

        if (rawPassword == null || storedPassword == null) {
            return false;
        }

        if (isBcryptHash(storedPassword)) {
            return passwordEncoder.matches(
                rawPassword,
                storedPassword
            );
        }

        // Compatibility with existing plain-text sample accounts.
        return rawPassword.equals(storedPassword);
    }

    // NORMALIZE EMAIL
    private String normalizeEmail(String email) {

        return email.trim().toLowerCase();
    }

    // NORMALIZE PHONE NUMBER
    private String normalizePhoneNumber(String phoneNumber) {

        return phoneNumber.trim();
    }

    // CONVERT ENTITY TO RESPONSE DTO
    private UserResponseDTO convertToResponseDTO(AppUser user) {

        return new UserResponseDTO(
            user.getUserId(),
            user.getFirstName(),
            user.getLastName(),
            user.getEmail(),
            user.getPhoneNumber(),
            user.getRole(),
            user.getRegistrationDate(),
            user.getStatus(),
            user.getProfileImageUrl()
        );
    }
}
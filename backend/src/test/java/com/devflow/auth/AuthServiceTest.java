package com.devflow.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.auth.dto.ChangePasswordRequest;
import com.devflow.auth.dto.RegisterRequest;
import com.devflow.auth.dto.UpdateProfileRequest;
import com.devflow.auth.dto.UserResponse;
import com.devflow.user.User;
import com.devflow.user.UserRepository;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, passwordEncoder);
    }

    @Test
    void registerCreatesUserWhenEmailIsFree() {
        RegisterRequest request = new RegisterRequest("Test@Example.com", "password123", "Test User");
        when(userRepository.existsByEmailIgnoreCase("test@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(java.util.UUID.randomUUID());
            return user;
        });

        UserResponse response = authService.register(request);

        assertEquals("test@example.com", response.email());
        assertEquals("Test User", response.displayName());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        RegisterRequest request = new RegisterRequest("test@example.com", "password123", "Test User");
        when(userRepository.existsByEmailIgnoreCase("test@example.com")).thenReturn(true);

        assertThrows(ResponseStatusException.class, () -> authService.register(request));
    }

    @Test
    void getByEmailRejectsUnknownUser() {
        when(userRepository.findByEmailIgnoreCase("missing@example.com")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> authService.getByEmail("missing@example.com"));
    }

    @Test
    void updateProfileUpdatesDisplayName() {
        User user = new User();
        user.setEmail("test@example.com");
        user.setDisplayName("Old");
        user.setPasswordHash("hashed");
        when(userRepository.findByEmailIgnoreCase("test@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = authService.updateProfile("test@example.com", new UpdateProfileRequest("New Name"));

        assertEquals("New Name", response.displayName());
    }

    @Test
    void changePasswordRejectsWrongCurrentPassword() {
        User user = new User();
        user.setEmail("test@example.com");
        user.setPasswordHash("hashed");
        when(userRepository.findByEmailIgnoreCase("test@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "hashed")).thenReturn(false);

        assertThrows(ResponseStatusException.class,
                () -> authService.changePassword("test@example.com", new ChangePasswordRequest("wrong", "newpass123")));
    }
}

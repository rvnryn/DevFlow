package com.devflow.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.auth.dto.ChangePasswordRequest;
import com.devflow.auth.dto.LoginRequest;
import com.devflow.auth.dto.RegisterRequest;
import com.devflow.auth.dto.UpdateProfileRequest;
import com.devflow.auth.dto.UserResponse;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthenticationManager authenticationManager;
    private final AuthRateLimitService authRateLimitService;

    public AuthController(AuthService authService, AuthenticationManager authenticationManager, AuthRateLimitService authRateLimitService) {
        this.authService = authService;
        this.authenticationManager = authenticationManager;
        this.authRateLimitService = authRateLimitService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest httpRequest) {
        enforceRateLimit("register", request.email(), httpRequest);
        UserResponse user = authService.register(request);
        authenticateAndCreateSession(request.email(), request.password(), httpRequest);
        clearRateLimit("register", request.email(), httpRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(user);
    }

    @PostMapping("/login")
    public UserResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        enforceRateLimit("login", request.email(), httpRequest);
        Authentication authentication = authenticateAndCreateSession(request.email(), request.password(), httpRequest);
        clearRateLimit("login", request.email(), httpRequest);
        return authService.getByEmail(authentication.getName());
    }

    @GetMapping("/me")
    public UserResponse me(Authentication authentication) {
        return authService.getByEmail(requireAuthentication(authentication).getName());
    }

    @PatchMapping("/profile")
    public UserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest request, Authentication authentication) {
        return authService.updateProfile(requireAuthentication(authentication).getName(), request);
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request, Authentication authentication) {
        authService.changePassword(requireAuthentication(authentication).getName(), request);
        return ResponseEntity.noContent().build();
    }

    private Authentication requireAuthentication(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        return authentication;
    }

    private void enforceRateLimit(String action, String email, HttpServletRequest request) {
        String ip = clientIp(request);
        AuthRateLimitService.RateLimitResult ipResult = authRateLimitService.check(
                action + "|ip|" + ip, AuthRateLimitService.MAX_ATTEMPTS_PER_IP);
        if (!ipResult.isAllowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many attempts. Try again in " + ipResult.retryAfterSeconds() + " seconds.");
        }

        AuthRateLimitService.RateLimitResult result = authRateLimitService.check(
                rateLimitKey(action, email, request), AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP);
        if (!result.isAllowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many attempts. Try again in " + result.retryAfterSeconds() + " seconds.");
        }
    }

    private void clearRateLimit(String action, String email, HttpServletRequest request) {
        authRateLimitService.reset(rateLimitKey(action, email, request));
        authRateLimitService.reset(action + "|ip|" + clientIp(request));
    }

    private String rateLimitKey(String action, String email, HttpServletRequest request) {
        String normalizedEmail = authService.normalizeEmail(email);
        String ip = clientIp(request);
        return action + "|ip-email|" + ip + "|" + normalizedEmail;
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() == null ? "unknown" : request.getRemoteAddr();
    }

    private Authentication authenticateAndCreateSession(String email, String password, HttpServletRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(authService.normalizeEmail(email), password));
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            HttpSession session = request.getSession(true);
            session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
            return authentication;
        } catch (AuthenticationException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
    }
}

package com.devflow.auth;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class AuthRateLimitServiceTest {

    @Test
    void blocksAfterMaxAttemptsForSameKey() {
        AuthRateLimitService service = new AuthRateLimitService();
        String key = "login|127.0.0.1|user@example.com";

        for (int i = 0; i < AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP; i++) {
            assertTrue(service.check(key, AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP).isAllowed(), "attempt " + (i + 1) + " should be allowed");
        }

        AuthRateLimitService.RateLimitResult blocked = service.check(key, AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP);
        assertFalse(blocked.isAllowed());
        assertTrue(blocked.retryAfterSeconds() > 0);
    }

    @Test
    void resetClearsAttempts() {
        AuthRateLimitService service = new AuthRateLimitService();
        String key = "login|127.0.0.1|user@example.com";

        for (int i = 0; i < AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP; i++) {
            service.check(key, AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP);
        }
        assertFalse(service.check(key, AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP).isAllowed());

        service.reset(key);
        assertTrue(service.check(key, AuthRateLimitService.MAX_ATTEMPTS_PER_EMAIL_IP).isAllowed());
    }
}

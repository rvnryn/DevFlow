package com.devflow.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.stereotype.Service;

@Service
public class AuthRateLimitService {

    static final int MAX_ATTEMPTS_PER_EMAIL_IP = 10;
    static final int MAX_ATTEMPTS_PER_IP = 30;
    static final Duration WINDOW = Duration.ofMinutes(10);
    private static final int MAX_KEYS = 5000;

    private final Map<String, Window> attempts = new ConcurrentHashMap<>();

    public RateLimitResult check(String key, int maxAttempts) {
        cleanupIfNeeded();
        long now = Instant.now().toEpochMilli();
        Window window = attempts.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStartMs >= WINDOW.toMillis()) {
                return new Window(now);
            }
            existing.count.incrementAndGet();
            return existing;
        });

        int count = window.count.get();
        if (count > maxAttempts) {
            long retryAfterSeconds = Math.max(1,
                    (window.windowStartMs + WINDOW.toMillis() - now + 999) / 1000);
            return RateLimitResult.blocked(retryAfterSeconds);
        }
        return RateLimitResult.allowed();
    }

    public void reset(String key) {
        attempts.remove(key);
    }

    private void cleanupIfNeeded() {
        if (attempts.size() < MAX_KEYS) {
            return;
        }
        long now = Instant.now().toEpochMilli();
        attempts.entrySet().removeIf(entry -> now - entry.getValue().windowStartMs >= WINDOW.toMillis());
        if (attempts.size() >= MAX_KEYS) {
            attempts.clear();
        }
    }

    private static final class Window {
        private final long windowStartMs;
        private final AtomicInteger count = new AtomicInteger(1);

        private Window(long windowStartMs) {
            this.windowStartMs = windowStartMs;
        }
    }

    public static final class RateLimitResult {
        private final boolean allowed;
        private final long retryAfterSeconds;

        private RateLimitResult(boolean allowed, long retryAfterSeconds) {
            this.allowed = allowed;
            this.retryAfterSeconds = retryAfterSeconds;
        }

        public static RateLimitResult allowed() {
            return new RateLimitResult(true, 0);
        }

        public static RateLimitResult blocked(long retryAfterSeconds) {
            return new RateLimitResult(false, retryAfterSeconds);
        }

        public boolean isAllowed() {
            return allowed;
        }

        public long retryAfterSeconds() {
            return retryAfterSeconds;
        }
    }
}

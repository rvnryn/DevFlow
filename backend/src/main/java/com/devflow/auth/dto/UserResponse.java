package com.devflow.auth.dto;

import java.util.UUID;

public record UserResponse(UUID id, String email, String displayName) {
}

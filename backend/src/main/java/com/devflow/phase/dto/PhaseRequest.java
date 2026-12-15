package com.devflow.phase.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PhaseRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 4000) String description) {
}

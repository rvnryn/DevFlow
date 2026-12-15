package com.devflow.phase.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotEmpty;

public record PhaseReorderRequest(@NotEmpty List<UUID> phaseIds) {
}

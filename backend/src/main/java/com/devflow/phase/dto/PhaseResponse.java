package com.devflow.phase.dto;

import java.time.Instant;
import java.util.UUID;

public record PhaseResponse(
        UUID id,
        UUID projectId,
        String name,
        String description,
        Integer position,
        int progressPercent,
        long totalTasks,
        long doneTasks,
        Instant createdAt,
        Instant updatedAt) {
}

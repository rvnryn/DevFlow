package com.devflow.project.dto;

import java.time.Instant;
import java.util.UUID;

import com.devflow.project.ProjectStatus;

public record ProjectResponse(
        UUID id,
        String name,
        String description,
        ProjectStatus status,
        int progressPercent,
        long totalTasks,
        long doneTasks,
        Instant createdAt,
        Instant updatedAt) {
}

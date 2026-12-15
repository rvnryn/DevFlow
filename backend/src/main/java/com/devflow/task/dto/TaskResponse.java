package com.devflow.task.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.devflow.task.TaskPriority;
import com.devflow.task.TaskStatus;

public record TaskResponse(
        UUID id,
        UUID phaseId,
        String title,
        String description,
        TaskPriority priority,
        TaskStatus status,
        LocalDate dueDate,
        Instant createdAt,
        Instant updatedAt) {
}

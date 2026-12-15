package com.devflow.task.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.devflow.task.TaskPriority;
import com.devflow.task.TaskStatus;

public record TaskRequest(
        @NotBlank @Size(max = 160) String title,
        @Size(max = 4000) String description,
        TaskPriority priority,
        TaskStatus status,
        LocalDate dueDate) {
}

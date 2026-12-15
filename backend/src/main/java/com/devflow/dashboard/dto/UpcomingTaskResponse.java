package com.devflow.dashboard.dto;

import java.time.LocalDate;
import java.util.UUID;

public record UpcomingTaskResponse(
        UUID id,
        UUID projectId,
        UUID phaseId,
        String projectName,
        String phaseName,
        String title,
        String status,
        String priority,
        LocalDate dueDate) {
}

package com.devflow.project.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.devflow.project.ProjectStatus;

public record ProjectRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 4000) String description,
        ProjectStatus status) {
}

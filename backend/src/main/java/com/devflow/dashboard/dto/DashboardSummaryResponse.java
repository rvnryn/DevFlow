package com.devflow.dashboard.dto;

import java.util.List;

import com.devflow.project.dto.ProjectResponse;

public record DashboardSummaryResponse(
        long totalProjects,
        long totalTasks,
        long completedTasks,
        long pendingTasks,
        long inProgressTasks,
        List<ProjectResponse> recentProjects,
        List<UpcomingTaskResponse> upcomingTasks) {
}

package com.devflow.dashboard;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.devflow.auth.AuthService;
import com.devflow.dashboard.dto.DashboardSummaryResponse;
import com.devflow.dashboard.dto.UpcomingTaskResponse;
import com.devflow.project.ProjectRepository;
import com.devflow.project.ProjectStatus;
import com.devflow.project.dto.ProjectResponse;
import com.devflow.task.TaskRepository;
import com.devflow.task.TaskStatus;
import com.devflow.user.User;

@Service
public class DashboardService {

    private final AuthService authService;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;

    public DashboardService(AuthService authService, ProjectRepository projectRepository, TaskRepository taskRepository) {
        this.authService = authService;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary(String email) {
        User user = authService.findEntityByEmail(email);
        var activeProjects = projectRepository.findAllByUserIdAndStatusNotOrderByUpdatedAtDesc(user.getId(), ProjectStatus.ARCHIVED);
        long totalProjects = activeProjects.size();
        long totalTasks = taskRepository.countByUser(user.getId());
        long completedTasks = taskRepository.countByUserAndStatus(user.getId(), TaskStatus.DONE);
        long inProgressTasks = taskRepository.countByUserAndStatus(user.getId(), TaskStatus.IN_PROGRESS);
        long pendingTasks = taskRepository.countByUserAndStatus(user.getId(), TaskStatus.TODO);

        List<ProjectResponse> recentProjects = activeProjects.stream().limit(5).map(project -> {
            long total = taskRepository.countByProject(project.getId(), user.getId());
            long done = taskRepository.countByProjectAndStatus(project.getId(), user.getId(), TaskStatus.DONE);
            int progress = total == 0 ? 0 : (int) Math.round((done * 100.0) / total);
            return new ProjectResponse(project.getId(), project.getName(), project.getDescription(), project.getStatus(), progress, total, done, project.getCreatedAt(), project.getUpdatedAt());
        }).toList();

        List<UpcomingTaskResponse> upcomingTasks = taskRepository.findUpcoming(user.getId(), LocalDate.now()).stream().limit(10)
                .map(task -> new UpcomingTaskResponse(
                        task.getId(),
                        task.getPhase().getProject().getId(),
                        task.getPhase().getId(),
                        task.getPhase().getProject().getName(),
                        task.getPhase().getName(),
                        task.getTitle(),
                        task.getStatus().name(),
                        task.getPriority().name(),
                        task.getDueDate()))
                .toList();

        return new DashboardSummaryResponse(totalProjects, totalTasks, completedTasks, pendingTasks, inProgressTasks, recentProjects, upcomingTasks);
    }
}

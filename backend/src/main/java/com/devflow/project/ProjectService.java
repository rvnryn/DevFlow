package com.devflow.project;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.auth.AuthService;
import com.devflow.project.dto.ProjectRequest;
import com.devflow.project.dto.ProjectResponse;
import com.devflow.task.TaskRepository;
import com.devflow.task.TaskStatus;
import com.devflow.user.User;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final AuthService authService;

    public ProjectService(ProjectRepository projectRepository, TaskRepository taskRepository, AuthService authService) {
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> list(String email, boolean includeArchived) {
        User user = authService.findEntityByEmail(email);
        List<Project> projects = includeArchived
                ? projectRepository.findAllByUserIdOrderByUpdatedAtDesc(user.getId())
                : projectRepository.findAllByUserIdAndStatusNotOrderByUpdatedAtDesc(user.getId(), ProjectStatus.ARCHIVED);
        return projects.stream().map(p -> toResponse(p, user.getId())).toList();
    }

    @Transactional
    public ProjectResponse create(String email, ProjectRequest request) {
        User user = authService.findEntityByEmail(email);
        Project project = new Project();
        project.setUser(user);
        apply(project, request);
        Project saved = projectRepository.save(project);
        return toResponse(saved, user.getId());
    }

    @Transactional(readOnly = true)
    public ProjectResponse get(String email, UUID projectId) {
        User user = authService.findEntityByEmail(email);
        return toResponse(getOwned(projectId, user.getId()), user.getId());
    }

    @Transactional
    public ProjectResponse update(String email, UUID projectId, ProjectRequest request) {
        User user = authService.findEntityByEmail(email);
        Project project = getOwned(projectId, user.getId());
        apply(project, request);
        return toResponse(projectRepository.save(project), user.getId());
    }

    @Transactional
    public void delete(String email, UUID projectId) {
        User user = authService.findEntityByEmail(email);
        Project project = getOwned(projectId, user.getId());
        projectRepository.delete(project);
    }

    private Project getOwned(UUID projectId, UUID userId) {
        return projectRepository.findByIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private void apply(Project project, ProjectRequest request) {
        project.setName(request.name().trim());
        project.setDescription(normalizeDescription(request.description()));
        project.setStatus(request.status() == null ? (project.getStatus() == null ? ProjectStatus.PLANNING : project.getStatus()) : request.status());
    }

    private String normalizeDescription(String description) {
        if (description == null) return null;
        String trimmed = description.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private ProjectResponse toResponse(Project project, UUID userId) {
        long total = taskRepository.countByProject(project.getId(), userId);
        long done = taskRepository.countByProjectAndStatus(project.getId(), userId, TaskStatus.DONE);
        int progress = total == 0 ? 0 : (int) Math.round((done * 100.0) / total);
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getStatus(),
                progress,
                total,
                done,
                project.getCreatedAt(),
                project.getUpdatedAt());
    }
}

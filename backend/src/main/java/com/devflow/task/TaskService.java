package com.devflow.task;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.auth.AuthService;
import com.devflow.phase.Phase;
import com.devflow.phase.PhaseRepository;
import com.devflow.task.dto.TaskRequest;
import com.devflow.task.dto.TaskResponse;
import com.devflow.user.User;

import jakarta.persistence.criteria.Predicate;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final PhaseRepository phaseRepository;
    private final AuthService authService;

    public TaskService(TaskRepository taskRepository, PhaseRepository phaseRepository, AuthService authService) {
        this.taskRepository = taskRepository;
        this.phaseRepository = phaseRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> list(String email, UUID projectId, UUID phaseId, TaskStatus status, TaskPriority priority,
            LocalDate dueFrom, LocalDate dueTo) {
        User user = authService.findEntityByEmail(email);
        requireOwnedPhase(projectId, phaseId, user.getId());

        Specification<Task> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("phase").get("id"), phaseId));
            predicates.add(cb.equal(root.get("phase").get("project").get("id"), projectId));
            predicates.add(cb.equal(root.get("phase").get("project").get("user").get("id"), user.getId()));
            if (status != null) predicates.add(cb.equal(root.get("status"), status));
            if (priority != null) predicates.add(cb.equal(root.get("priority"), priority));
            if (dueFrom != null) predicates.add(cb.greaterThanOrEqualTo(root.get("dueDate"), dueFrom));
            if (dueTo != null) predicates.add(cb.lessThanOrEqualTo(root.get("dueDate"), dueTo));
            query.orderBy(cb.asc(root.get("dueDate")), cb.desc(root.get("updatedAt")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return taskRepository.findAll(spec).stream().map(this::toResponse).toList();
    }

    @Transactional
    public TaskResponse create(String email, UUID projectId, UUID phaseId, TaskRequest request) {
        User user = authService.findEntityByEmail(email);
        Phase phase = requireOwnedPhase(projectId, phaseId, user.getId());
        Task task = new Task();
        task.setPhase(phase);
        apply(task, request, true);
        return toResponse(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse update(String email, UUID projectId, UUID phaseId, UUID taskId, TaskRequest request) {
        User user = authService.findEntityByEmail(email);
        Task task = taskRepository.findOwned(taskId, phaseId, projectId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        apply(task, request, false);
        return toResponse(taskRepository.save(task));
    }

    @Transactional
    public void delete(String email, UUID projectId, UUID phaseId, UUID taskId) {
        User user = authService.findEntityByEmail(email);
        Task task = taskRepository.findOwned(taskId, phaseId, projectId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        taskRepository.delete(task);
    }

    private Phase requireOwnedPhase(UUID projectId, UUID phaseId, UUID userId) {
        return phaseRepository.findOwned(phaseId, projectId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Phase not found"));
    }

    private void apply(Task task, TaskRequest request, boolean creating) {
        task.setTitle(request.title().trim());
        task.setDescription(normalizeDescription(request.description()));
        task.setPriority(request.priority() != null ? request.priority() : (creating || task.getPriority() == null ? TaskPriority.MEDIUM : task.getPriority()));
        task.setStatus(request.status() != null ? request.status() : (creating || task.getStatus() == null ? TaskStatus.TODO : task.getStatus()));
        task.setDueDate(request.dueDate());
    }

    private String normalizeDescription(String description) {
        if (description == null) return null;
        String trimmed = description.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private TaskResponse toResponse(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getPhase().getId(),
                task.getTitle(),
                task.getDescription(),
                task.getPriority(),
                task.getStatus(),
                task.getDueDate(),
                task.getCreatedAt(),
                task.getUpdatedAt());
    }
}

package com.devflow.task;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.task.dto.TaskRequest;
import com.devflow.task.dto.TaskResponse;

@RestController
@RequestMapping("/api/projects/{projectId}/phases/{phaseId}/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<TaskResponse> list(Authentication authentication,
            @PathVariable UUID projectId,
            @PathVariable UUID phaseId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueTo) {
        return taskService.list(requireEmail(authentication), projectId, phaseId, status, priority, dueFrom, dueTo);
    }

    @PostMapping
    public ResponseEntity<TaskResponse> create(Authentication authentication,
            @PathVariable UUID projectId,
            @PathVariable UUID phaseId,
            @Valid @RequestBody TaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.create(requireEmail(authentication), projectId, phaseId, request));
    }

    @PutMapping("/{taskId}")
    public TaskResponse update(Authentication authentication,
            @PathVariable UUID projectId,
            @PathVariable UUID phaseId,
            @PathVariable UUID taskId,
            @Valid @RequestBody TaskRequest request) {
        return taskService.update(requireEmail(authentication), projectId, phaseId, taskId, request);
    }

    @DeleteMapping("/{taskId}")
    public ResponseEntity<Void> delete(Authentication authentication,
            @PathVariable UUID projectId,
            @PathVariable UUID phaseId,
            @PathVariable UUID taskId) {
        taskService.delete(requireEmail(authentication), projectId, phaseId, taskId);
        return ResponseEntity.noContent().build();
    }

    private String requireEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        return authentication.getName();
    }
}

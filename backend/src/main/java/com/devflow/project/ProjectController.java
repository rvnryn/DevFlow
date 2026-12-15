package com.devflow.project;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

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

import com.devflow.project.dto.ProjectRequest;
import com.devflow.project.dto.ProjectResponse;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<ProjectResponse> list(Authentication authentication,
            @RequestParam(defaultValue = "false") boolean includeArchived) {
        return projectService.list(requireEmail(authentication), includeArchived);
    }

    @PostMapping
    public ResponseEntity<ProjectResponse> create(Authentication authentication, @Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.create(requireEmail(authentication), request));
    }

    @GetMapping("/{projectId}")
    public ProjectResponse get(Authentication authentication, @PathVariable UUID projectId) {
        return projectService.get(requireEmail(authentication), projectId);
    }

    @PutMapping("/{projectId}")
    public ProjectResponse update(Authentication authentication, @PathVariable UUID projectId,
            @Valid @RequestBody ProjectRequest request) {
        return projectService.update(requireEmail(authentication), projectId, request);
    }

    @DeleteMapping("/{projectId}")
    public ResponseEntity<Void> delete(Authentication authentication, @PathVariable UUID projectId) {
        projectService.delete(requireEmail(authentication), projectId);
        return ResponseEntity.noContent().build();
    }

    private String requireEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        return authentication.getName();
    }
}

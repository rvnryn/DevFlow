package com.devflow.project;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.auth.AuthService;
import com.devflow.project.dto.ProjectRequest;
import com.devflow.task.TaskRepository;
import com.devflow.task.TaskStatus;
import com.devflow.user.User;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    @Mock
    private ProjectRepository projectRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private AuthService authService;

    private ProjectService projectService;

    @BeforeEach
    void setUp() {
        projectService = new ProjectService(projectRepository, taskRepository, authService);
    }

    @Test
    void createAssignsOwnerAndDefaultsStatus() {
        User user = new User();
        user.setId(UUID.randomUUID());
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> inv.getArgument(0));
        when(taskRepository.countByProject(any(), any())).thenReturn(0L);
        when(taskRepository.countByProjectAndStatus(any(), any(), any(TaskStatus.class))).thenReturn(0L);

        ProjectRequest request = new ProjectRequest("My Project", " desc ", null);
        var response = projectService.create("owner@example.com", request);

        assertEquals("My Project", response.name());
        assertEquals("desc", response.description());
        assertEquals(ProjectStatus.PLANNING, response.status());
        assertEquals(0, response.progressPercent());
    }

    @Test
    void getRejectsMissingOwnedProject() {
        User user = new User();
        user.setId(UUID.randomUUID());
        UUID projectId = UUID.randomUUID();
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(projectRepository.findByIdAndUserId(projectId, user.getId())).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> projectService.get("owner@example.com", projectId));
    }
}

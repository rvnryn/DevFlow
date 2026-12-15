package com.devflow.phase;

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
import com.devflow.phase.dto.PhaseRequest;
import com.devflow.project.Project;
import com.devflow.project.ProjectRepository;
import com.devflow.task.TaskRepository;
import com.devflow.task.TaskStatus;
import com.devflow.user.User;

@ExtendWith(MockitoExtension.class)
class PhaseServiceTest {

    @Mock
    private PhaseRepository phaseRepository;
    @Mock
    private ProjectRepository projectRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private AuthService authService;

    private PhaseService phaseService;

    @BeforeEach
    void setUp() {
        phaseService = new PhaseService(phaseRepository, projectRepository, taskRepository, authService);
    }

    @Test
    void createUsesNextPosition() {
        User user = new User();
        user.setId(UUID.randomUUID());
        Project project = new Project();
        project.setUser(user);
        project.setName("P");
        UUID projectId = UUID.randomUUID();
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(projectRepository.findByIdAndUserId(any(), any())).thenReturn(Optional.of(project));
        when(phaseRepository.findMaxPosition(any())).thenReturn(2);
        when(phaseRepository.save(any(Phase.class))).thenAnswer(inv -> inv.getArgument(0));
        when(taskRepository.countByPhase(any(), any(), any())).thenReturn(0L);
        when(taskRepository.countByPhaseAndStatus(any(), any(), any(), any(TaskStatus.class))).thenReturn(0L);

        PhaseRequest req = new PhaseRequest("Phase A", "desc");
        var res = phaseService.create("owner@example.com", projectId, req);

        assertEquals("Phase A", res.name());
        assertEquals(3, res.position());
        assertEquals(0, res.progressPercent());
    }

    @Test
    void listRejectsNonOwnedProject() {
        User user = new User();
        user.setId(UUID.randomUUID());
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(projectRepository.findByIdAndUserId(any(), any())).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> phaseService.list("owner@example.com", UUID.randomUUID()));
    }
}

package com.devflow.task;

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
import com.devflow.phase.Phase;
import com.devflow.phase.PhaseRepository;
import com.devflow.project.Project;
import com.devflow.task.dto.TaskRequest;
import com.devflow.user.User;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;
    @Mock
    private PhaseRepository phaseRepository;
    @Mock
    private AuthService authService;

    private TaskService taskService;

    @BeforeEach
    void setUp() {
        taskService = new TaskService(taskRepository, phaseRepository, authService);
    }

    @Test
    void createDefaultsStatusAndPriority() {
        User user = new User();
        user.setId(UUID.randomUUID());
        Project project = new Project();
        project.setUser(user);
        Phase phase = new Phase();
        phase.setProject(project);

        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(phaseRepository.findOwned(any(), any(), any())).thenReturn(Optional.of(phase));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskRequest req = new TaskRequest("Task 1", " desc ", null, null, null);
        var res = taskService.create("owner@example.com", UUID.randomUUID(), UUID.randomUUID(), req);

        assertEquals("Task 1", res.title());
        assertEquals("desc", res.description());
        assertEquals(TaskPriority.MEDIUM, res.priority());
        assertEquals(TaskStatus.TODO, res.status());
    }

    @Test
    void updateRejectsNonOwnedTask() {
        User user = new User();
        user.setId(UUID.randomUUID());
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(taskRepository.findOwned(any(), any(), any(), any())).thenReturn(Optional.empty());

        TaskRequest req = new TaskRequest("Task", null, TaskPriority.HIGH, TaskStatus.DONE, null);
        assertThrows(ResponseStatusException.class,
                () -> taskService.update("owner@example.com", UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), req));
    }
}

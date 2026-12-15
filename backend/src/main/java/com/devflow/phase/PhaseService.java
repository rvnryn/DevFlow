package com.devflow.phase;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.auth.AuthService;
import com.devflow.phase.dto.PhaseRequest;
import com.devflow.phase.dto.PhaseResponse;
import com.devflow.project.Project;
import com.devflow.project.ProjectRepository;
import com.devflow.task.TaskRepository;
import com.devflow.task.TaskStatus;
import com.devflow.user.User;

@Service
public class PhaseService {

    private final PhaseRepository phaseRepository;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final AuthService authService;

    public PhaseService(PhaseRepository phaseRepository, ProjectRepository projectRepository, TaskRepository taskRepository, AuthService authService) {
        this.phaseRepository = phaseRepository;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public List<PhaseResponse> list(String email, UUID projectId) {
        User user = authService.findEntityByEmail(email);
        requireOwnedProject(projectId, user.getId());
        return phaseRepository.findAllByProjectAndUser(projectId, user.getId()).stream().map(p -> toResponse(p, user.getId())).toList();
    }

    @Transactional
    public PhaseResponse create(String email, UUID projectId, PhaseRequest request) {
        User user = authService.findEntityByEmail(email);
        Project project = requireOwnedProject(projectId, user.getId());
        Phase phase = new Phase();
        phase.setProject(project);
        phase.setName(request.name().trim());
        phase.setDescription(normalizeDescription(request.description()));
        phase.setPosition(phaseRepository.findMaxPosition(projectId) + 1);
        return toResponse(phaseRepository.save(phase), user.getId());
    }

    @Transactional
    public PhaseResponse update(String email, UUID projectId, UUID phaseId, PhaseRequest request) {
        User user = authService.findEntityByEmail(email);
        Phase phase = phaseRepository.findOwned(phaseId, projectId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Phase not found"));
        phase.setName(request.name().trim());
        phase.setDescription(normalizeDescription(request.description()));
        return toResponse(phaseRepository.save(phase), user.getId());
    }

    @Transactional
    public void delete(String email, UUID projectId, UUID phaseId) {
        User user = authService.findEntityByEmail(email);
        Phase phase = phaseRepository.findOwned(phaseId, projectId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Phase not found"));
        phaseRepository.delete(phase);
    }

    @Transactional
    public List<PhaseResponse> reorder(String email, UUID projectId, List<UUID> phaseIds) {
        User user = authService.findEntityByEmail(email);
        requireOwnedProject(projectId, user.getId());
        List<Phase> phases = phaseRepository.findAllByProjectAndUser(projectId, user.getId());

        if (phaseIds.size() != phases.size() || new HashSet<>(phaseIds).size() != phaseIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phase list must include each phase exactly once");
        }

        Map<UUID, Phase> byId = phases.stream().collect(Collectors.toMap(Phase::getId, p -> p));
        if (!byId.keySet().equals(new HashSet<>(phaseIds))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phase list does not match project phases");
        }

        int offset = 100000;
        for (Phase phase : phases) {
            phase.setPosition(phase.getPosition() + offset);
        }
        phaseRepository.saveAllAndFlush(phases);

        for (int i = 0; i < phaseIds.size(); i++) {
            byId.get(phaseIds.get(i)).setPosition(i);
        }
        phaseRepository.saveAll(phases);
        return phaseRepository.findAllByProjectAndUser(projectId, user.getId()).stream().map(p -> toResponse(p, user.getId())).toList();
    }

    private Project requireOwnedProject(UUID projectId, UUID userId) {
        return projectRepository.findByIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private String normalizeDescription(String description) {
        if (description == null) return null;
        String trimmed = description.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private PhaseResponse toResponse(Phase phase, UUID userId) {
        long total = taskRepository.countByPhase(phase.getId(), phase.getProject().getId(), userId);
        long done = taskRepository.countByPhaseAndStatus(phase.getId(), phase.getProject().getId(), userId, TaskStatus.DONE);
        int progress = total == 0 ? 0 : (int) Math.round((done * 100.0) / total);
        return new PhaseResponse(
                phase.getId(),
                phase.getProject().getId(),
                phase.getName(),
                phase.getDescription(),
                phase.getPosition(),
                progress,
                total,
                done,
                phase.getCreatedAt(),
                phase.getUpdatedAt());
    }
}

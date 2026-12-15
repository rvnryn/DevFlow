package com.devflow.phase;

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
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.devflow.phase.dto.PhaseReorderRequest;
import com.devflow.phase.dto.PhaseRequest;
import com.devflow.phase.dto.PhaseResponse;

@RestController
@RequestMapping("/api/projects/{projectId}/phases")
public class PhaseController {

    private final PhaseService phaseService;

    public PhaseController(PhaseService phaseService) {
        this.phaseService = phaseService;
    }

    @GetMapping
    public List<PhaseResponse> list(Authentication authentication, @PathVariable UUID projectId) {
        return phaseService.list(requireEmail(authentication), projectId);
    }

    @PostMapping
    public ResponseEntity<PhaseResponse> create(Authentication authentication, @PathVariable UUID projectId,
            @Valid @RequestBody PhaseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(phaseService.create(requireEmail(authentication), projectId, request));
    }

    @PutMapping("/reorder")
    public List<PhaseResponse> reorder(Authentication authentication, @PathVariable UUID projectId,
            @Valid @RequestBody PhaseReorderRequest request) {
        return phaseService.reorder(requireEmail(authentication), projectId, request.phaseIds());
    }

    @PutMapping("/{phaseId}")
    public PhaseResponse update(Authentication authentication, @PathVariable UUID projectId, @PathVariable UUID phaseId,
            @Valid @RequestBody PhaseRequest request) {
        return phaseService.update(requireEmail(authentication), projectId, phaseId, request);
    }

    @DeleteMapping("/{phaseId}")
    public ResponseEntity<Void> delete(Authentication authentication, @PathVariable UUID projectId, @PathVariable UUID phaseId) {
        phaseService.delete(requireEmail(authentication), projectId, phaseId);
        return ResponseEntity.noContent().build();
    }

    private String requireEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        return authentication.getName();
    }
}

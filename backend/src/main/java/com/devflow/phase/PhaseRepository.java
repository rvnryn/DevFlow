package com.devflow.phase;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PhaseRepository extends JpaRepository<Phase, UUID> {

    @Query("select p from Phase p where p.project.id = :projectId and p.project.user.id = :userId order by p.position asc")
    List<Phase> findAllByProjectAndUser(@Param("projectId") UUID projectId, @Param("userId") UUID userId);

    @Query("select p from Phase p where p.id = :phaseId and p.project.id = :projectId and p.project.user.id = :userId")
    Optional<Phase> findOwned(@Param("phaseId") UUID phaseId, @Param("projectId") UUID projectId, @Param("userId") UUID userId);

    @Query("select coalesce(max(p.position), -1) from Phase p where p.project.id = :projectId")
    int findMaxPosition(@Param("projectId") UUID projectId);
}

package com.devflow.task;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

    @Query("select t from Task t where t.id = :taskId and t.phase.id = :phaseId and t.phase.project.id = :projectId and t.phase.project.user.id = :userId")
    Optional<Task> findOwned(@Param("taskId") UUID taskId, @Param("phaseId") UUID phaseId, @Param("projectId") UUID projectId, @Param("userId") UUID userId);

    @Query("select count(t) from Task t where t.phase.project.id = :projectId and t.phase.project.user.id = :userId")
    long countByProject(@Param("projectId") UUID projectId, @Param("userId") UUID userId);

    @Query("select count(t) from Task t where t.phase.project.id = :projectId and t.phase.project.user.id = :userId and t.status = :status")
    long countByProjectAndStatus(@Param("projectId") UUID projectId, @Param("userId") UUID userId, @Param("status") TaskStatus status);

    @Query("select count(t) from Task t where t.phase.id = :phaseId and t.phase.project.id = :projectId and t.phase.project.user.id = :userId")
    long countByPhase(@Param("phaseId") UUID phaseId, @Param("projectId") UUID projectId, @Param("userId") UUID userId);

    @Query("select count(t) from Task t where t.phase.id = :phaseId and t.phase.project.id = :projectId and t.phase.project.user.id = :userId and t.status = :status")
    long countByPhaseAndStatus(@Param("phaseId") UUID phaseId, @Param("projectId") UUID projectId, @Param("userId") UUID userId, @Param("status") TaskStatus status);

    @Query("select count(t) from Task t where t.phase.project.user.id = :userId")
    long countByUser(@Param("userId") UUID userId);

    @Query("select count(t) from Task t where t.phase.project.user.id = :userId and t.status = :status")
    long countByUserAndStatus(@Param("userId") UUID userId, @Param("status") TaskStatus status);

    @Query("select t from Task t where t.phase.project.user.id = :userId and t.status <> com.devflow.task.TaskStatus.DONE and t.dueDate is not null and t.dueDate >= :from order by t.dueDate asc, t.updatedAt desc")
    List<Task> findUpcoming(@Param("userId") UUID userId, @Param("from") LocalDate from);
}

package com.hrms.leave.repository;

import com.hrms.leave.entity.LeaveRequest;
import com.hrms.leave.entity.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    boolean existsByEmployeeId(Long employeeId);

    boolean existsByLeaveTypeId(Long leaveTypeId);

    long countByEmployeeIdAndStatus(Long employeeId, LeaveStatus status);

    /** Requests of one employee that overlap [from, to]:  existing.fromDate <= to AND existing.toDate >= from. */
    List<LeaveRequest> findByEmployeeIdAndStatusInAndFromDateLessThanEqualAndToDateGreaterThanEqual(
            Long employeeId, Collection<LeaveStatus> statuses, LocalDate to, LocalDate from);

    /** Used to calculate how much of a leave type's yearly quota is already consumed. */
    List<LeaveRequest> findByEmployeeIdAndLeaveTypeIdAndStatusInAndFromDateBetween(
            Long employeeId, Long leaveTypeId, Collection<LeaveStatus> statuses, LocalDate start, LocalDate end);

    List<LeaveRequest> findByEmployeeIdAndFromDateBetween(Long employeeId, LocalDate start, LocalDate end);

    List<LeaveRequest> findByStatusAndFromDateLessThanEqualAndToDateGreaterThanEqual(
            LeaveStatus status, LocalDate to, LocalDate from);
}

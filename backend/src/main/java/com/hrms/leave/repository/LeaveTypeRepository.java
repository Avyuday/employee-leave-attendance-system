package com.hrms.leave.repository;

import com.hrms.leave.entity.LeaveType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LeaveTypeRepository extends JpaRepository<LeaveType, Long> {

    boolean existsByLeaveCodeIgnoreCase(String leaveCode);

    boolean existsByLeaveCodeIgnoreCaseAndIdNot(String leaveCode, Long id);
}

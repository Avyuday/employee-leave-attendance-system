package com.hrms.leave.repository;

import com.hrms.leave.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    boolean existsByEmployeeId(Long employeeId);

    boolean existsByEmployeeIdAndAttendanceDate(Long employeeId, LocalDate attendanceDate);

    boolean existsByEmployeeIdAndAttendanceDateAndIdNot(Long employeeId, LocalDate attendanceDate, Long id);

    List<Attendance> findByAttendanceDateBetween(LocalDate start, LocalDate end);
}

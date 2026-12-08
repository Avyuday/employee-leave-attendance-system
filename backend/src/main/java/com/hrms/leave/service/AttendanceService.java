package com.hrms.leave.service;

import com.hrms.leave.dto.AttendanceDto;
import com.hrms.leave.entity.Attendance;
import com.hrms.leave.entity.AttendanceStatus;
import com.hrms.leave.entity.Employee;
import com.hrms.leave.entity.EmployeeStatus;
import com.hrms.leave.entity.LeaveRequest;
import com.hrms.leave.entity.LeaveStatus;
import com.hrms.leave.exception.BusinessRuleException;
import com.hrms.leave.exception.ConflictException;
import com.hrms.leave.exception.ResourceNotFoundException;
import com.hrms.leave.repository.AttendanceRepository;
import com.hrms.leave.repository.EmployeeRepository;
import com.hrms.leave.repository.LeaveRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;

/**
 * Attendance rules:
 *  - one record per employee per date                                       (409)
 *  - employee must be ACTIVE when a record is created and not before joining (422)
 *  - checkOut needs checkIn and must be later than it                        (422)
 *  - PRESENT / HALF_DAY / WORK_FROM_HOME need a check-in; ABSENT / ON_LEAVE must not have times (422)
 *  - ON_LEAVE is only valid on a day covered by an APPROVED leave request, and a day covered by
 *    approved leave cannot be marked PRESENT / HALF_DAY / WORK_FROM_HOME                       (422)
 */
@Service
@Transactional
public class AttendanceService {

    private final AttendanceRepository repo;
    private final EmployeeRepository employeeRepo;
    private final LeaveRequestRepository leaveRequestRepo;

    public AttendanceService(AttendanceRepository repo, EmployeeRepository employeeRepo,
                             LeaveRequestRepository leaveRequestRepo) {
        this.repo = repo;
        this.employeeRepo = employeeRepo;
        this.leaveRequestRepo = leaveRequestRepo;
    }

    /** month = "yyyy-MM" (optional). */
    @Transactional(readOnly = true)
    public List<AttendanceDto.Response> findAll(Long employeeId, LocalDate date, String month) {
        List<Attendance> source;
        if (month != null && !month.isBlank()) {
            YearMonth ym = YearMonth.parse(month);
            source = repo.findByAttendanceDateBetween(ym.atDay(1), ym.atEndOfMonth());
        } else {
            source = repo.findAll();
        }
        return source.stream()
                .filter(a -> employeeId == null || a.getEmployee().getId().equals(employeeId))
                .filter(a -> date == null || a.getAttendanceDate().equals(date))
                .sorted(Comparator.comparing(Attendance::getAttendanceDate).reversed()
                        .thenComparing(a -> a.getEmployee().getEmployeeCode()))
                .map(AttendanceDto.Response::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AttendanceDto.Response findById(Long id) {
        return AttendanceDto.Response.from(find(id));
    }

    public AttendanceDto.Response create(AttendanceDto.Request r) {
        Employee employee = employee(r.employeeId());
        if (employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("employeeId", "Cannot record attendance for an INACTIVE employee");
        }
        if (repo.existsByEmployeeIdAndAttendanceDate(r.employeeId(), r.attendanceDate())) {
            throw new ConflictException("attendanceDate", "Attendance for " + employee.getFullName()
                    + " on " + r.attendanceDate() + " already exists. Edit the existing record instead.");
        }
        validate(employee, r);
        Attendance a = new Attendance();
        apply(a, employee, r);
        return AttendanceDto.Response.from(repo.save(a));
    }

    public AttendanceDto.Response update(Long id, AttendanceDto.Request r) {
        Attendance a = find(id);
        Employee employee = employee(r.employeeId());
        if (repo.existsByEmployeeIdAndAttendanceDateAndIdNot(r.employeeId(), r.attendanceDate(), id)) {
            throw new ConflictException("attendanceDate", "Attendance for " + employee.getFullName()
                    + " on " + r.attendanceDate() + " already exists");
        }
        validate(employee, r);
        apply(a, employee, r);
        return AttendanceDto.Response.from(repo.save(a));
    }

    public void delete(Long id) {
        repo.delete(find(id));
    }

    private void validate(Employee employee, AttendanceDto.Request r) {
        if (r.attendanceDate().isBefore(employee.getJoiningDate())) {
            throw new BusinessRuleException("attendanceDate",
                    "Attendance date is before the employee's joining date (" + employee.getJoiningDate() + ")");
        }
        LocalTime in = r.checkIn();
        LocalTime out = r.checkOut();
        AttendanceStatus status = r.attendanceStatus();

        if (out != null && in == null) {
            throw new BusinessRuleException("checkIn", "Check-in is required when check-out is given");
        }
        if (in != null && out != null && !out.isAfter(in)) {
            throw new BusinessRuleException("checkOut", "Check-out must be later than check-in");
        }
        boolean worked = status == AttendanceStatus.PRESENT || status == AttendanceStatus.HALF_DAY
                || status == AttendanceStatus.WORK_FROM_HOME;
        if (worked && in == null) {
            throw new BusinessRuleException("checkIn", "Check-in time is required for status " + status);
        }
        if (!worked && (in != null || out != null)) {
            throw new BusinessRuleException("attendanceStatus",
                    "ABSENT and ON_LEAVE records cannot have check-in or check-out times");
        }
        boolean onApprovedLeave = !leaveRequestRepo
                .findByStatusAndFromDateLessThanEqualAndToDateGreaterThanEqual(
                        LeaveStatus.APPROVED, r.attendanceDate(), r.attendanceDate())
                .stream()
                .filter((LeaveRequest lr) -> lr.getEmployee().getId().equals(employee.getId()))
                .toList()
                .isEmpty();
        if (status == AttendanceStatus.ON_LEAVE && !onApprovedLeave) {
            throw new BusinessRuleException("attendanceStatus",
                    "ON_LEAVE needs an APPROVED leave request covering " + r.attendanceDate());
        }
        if (worked && onApprovedLeave) {
            throw new BusinessRuleException("attendanceStatus",
                    "The employee is on APPROVED leave on " + r.attendanceDate() + "; mark the day as ON_LEAVE");
        }
    }

    private void apply(Attendance a, Employee employee, AttendanceDto.Request r) {
        a.setEmployee(employee);
        a.setAttendanceDate(r.attendanceDate());
        a.setCheckIn(r.checkIn());
        a.setCheckOut(r.checkOut());
        a.setAttendanceStatus(r.attendanceStatus());
        a.setRemarks(r.remarks() == null || r.remarks().isBlank() ? null : r.remarks().trim());
    }

    private Attendance find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Attendance record", id));
    }

    private Employee employee(Long id) {
        return employeeRepo.findById(id)
                .orElseThrow(() -> new BusinessRuleException("employeeId", "Selected employee does not exist"));
    }
}

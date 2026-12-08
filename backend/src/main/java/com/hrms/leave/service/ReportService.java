package com.hrms.leave.service;

import com.hrms.leave.dto.LeaveRequestDto;
import com.hrms.leave.dto.ReportDto;
import com.hrms.leave.entity.Attendance;
import com.hrms.leave.entity.AttendanceStatus;
import com.hrms.leave.entity.Employee;
import com.hrms.leave.entity.EmployeeStatus;
import com.hrms.leave.entity.LeaveRequest;
import com.hrms.leave.entity.LeaveStatus;
import com.hrms.leave.repository.AttendanceRepository;
import com.hrms.leave.repository.DepartmentRepository;
import com.hrms.leave.repository.EmployeeRepository;
import com.hrms.leave.repository.LeaveRequestRepository;
import com.hrms.leave.util.WorkingDays;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Read-only summaries for the dashboard and the monthly report. */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private final EmployeeRepository employeeRepo;
    private final DepartmentRepository departmentRepo;
    private final LeaveRequestRepository leaveRequestRepo;
    private final AttendanceRepository attendanceRepo;

    public ReportService(EmployeeRepository employeeRepo, DepartmentRepository departmentRepo,
                         LeaveRequestRepository leaveRequestRepo, AttendanceRepository attendanceRepo) {
        this.employeeRepo = employeeRepo;
        this.departmentRepo = departmentRepo;
        this.leaveRequestRepo = leaveRequestRepo;
        this.attendanceRepo = attendanceRepo;
    }

    public ReportDto.Dashboard dashboard() {
        LocalDate today = LocalDate.now();
        YearMonth month = YearMonth.from(today);

        List<Employee> employees = employeeRepo.findAll();
        long activeEmployees = employees.stream().filter(e -> e.getStatus() == EmployeeStatus.ACTIVE).count();

        List<LeaveRequest> requests = leaveRequestRepo.findAll();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (LeaveStatus s : LeaveStatus.values()) {
            byStatus.put(s.name(), requests.stream().filter(r -> r.getStatus() == s).count());
        }
        long onLeaveToday = requests.stream()
                .filter(r -> r.getStatus() == LeaveStatus.APPROVED
                        && !r.getFromDate().isAfter(today) && !r.getToDate().isBefore(today))
                .count();

        List<Attendance> monthRecords = attendanceRepo.findByAttendanceDateBetween(month.atDay(1), month.atEndOfMonth());
        Map<String, Long> attendanceByStatus = new LinkedHashMap<>();
        for (AttendanceStatus s : AttendanceStatus.values()) {
            attendanceByStatus.put(s.name(), monthRecords.stream().filter(a -> a.getAttendanceStatus() == s).count());
        }
        long presentToday = monthRecords.stream()
                .filter(a -> a.getAttendanceDate().equals(today) && isWorked(a.getAttendanceStatus()))
                .count();

        List<LeaveRequestDto.Response> pendingQueue = requests.stream()
                .filter(r -> r.getStatus() == LeaveStatus.PENDING)
                .sorted(Comparator.comparing(LeaveRequest::getFromDate))
                .limit(6)
                .map(LeaveRequestDto.Response::from)
                .toList();

        List<LeaveRequestDto.Response> upcoming = requests.stream()
                .filter(r -> r.getStatus() == LeaveStatus.APPROVED && !r.getToDate().isBefore(today))
                .sorted(Comparator.comparing(LeaveRequest::getFromDate))
                .limit(6)
                .map(LeaveRequestDto.Response::from)
                .toList();

        return new ReportDto.Dashboard(employees.size(), activeEmployees, departmentRepo.count(),
                byStatus.get(LeaveStatus.PENDING.name()), onLeaveToday, presentToday,
                attendanceByStatus, byStatus, pendingQueue, upcoming);
    }

    /** Employee-wise attendance and approved-leave summary for one month. */
    public List<ReportDto.MonthlySummary> monthly(Integer year, Integer month, Long employeeId, Long departmentId) {
        YearMonth ym = (year == null || month == null) ? YearMonth.now() : YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        Map<Long, List<Attendance>> attendanceByEmployee = new HashMap<>();
        for (Attendance a : attendanceRepo.findByAttendanceDateBetween(start, end)) {
            attendanceByEmployee.computeIfAbsent(a.getEmployee().getId(), k -> new java.util.ArrayList<>()).add(a);
        }
        Map<Long, Long> leaveDaysByEmployee = new HashMap<>();
        for (LeaveRequest r : leaveRequestRepo.findByStatusAndFromDateLessThanEqualAndToDateGreaterThanEqual(
                LeaveStatus.APPROVED, end, start)) {
            LocalDate from = r.getFromDate().isBefore(start) ? start : r.getFromDate();
            LocalDate to = r.getToDate().isAfter(end) ? end : r.getToDate();
            leaveDaysByEmployee.merge(r.getEmployee().getId(), (long) WorkingDays.count(from, to), Long::sum);
        }

        return employeeRepo.findAll().stream()
                .filter(e -> employeeId == null || e.getId().equals(employeeId))
                .filter(e -> departmentId == null || e.getDepartment().getId().equals(departmentId))
                .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE || attendanceByEmployee.containsKey(e.getId()))
                .sorted(Comparator.comparing(Employee::getEmployeeCode, String.CASE_INSENSITIVE_ORDER))
                .map(e -> {
                    List<Attendance> rows = attendanceByEmployee.getOrDefault(e.getId(), List.of());
                    long present = rows.stream().filter(a -> a.getAttendanceStatus() == AttendanceStatus.PRESENT
                            || a.getAttendanceStatus() == AttendanceStatus.WORK_FROM_HOME).count();
                    long half = count(rows, AttendanceStatus.HALF_DAY);
                    long absent = count(rows, AttendanceStatus.ABSENT);
                    long onLeave = count(rows, AttendanceStatus.ON_LEAVE);
                    return new ReportDto.MonthlySummary(e.getId(), e.getEmployeeCode(), e.getFullName(),
                            e.getDepartment().getDepartmentName(), present, half, absent, onLeave,
                            leaveDaysByEmployee.getOrDefault(e.getId(), 0L));
                })
                .toList();
    }

    private long count(List<Attendance> rows, AttendanceStatus status) {
        return rows.stream().filter(a -> a.getAttendanceStatus() == status).count();
    }

    private boolean isWorked(AttendanceStatus s) {
        return s == AttendanceStatus.PRESENT || s == AttendanceStatus.HALF_DAY
                || s == AttendanceStatus.WORK_FROM_HOME;
    }
}

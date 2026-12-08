package com.hrms.leave.service;

import com.hrms.leave.dto.EmployeeDto;
import com.hrms.leave.entity.Department;
import com.hrms.leave.entity.Employee;
import com.hrms.leave.entity.EmployeeStatus;
import com.hrms.leave.entity.LeaveRequest;
import com.hrms.leave.entity.LeaveStatus;
import com.hrms.leave.entity.LeaveType;
import com.hrms.leave.exception.BusinessRuleException;
import com.hrms.leave.exception.ConflictException;
import com.hrms.leave.exception.ResourceNotFoundException;
import com.hrms.leave.repository.AttendanceRepository;
import com.hrms.leave.repository.DepartmentRepository;
import com.hrms.leave.repository.EmployeeRepository;
import com.hrms.leave.repository.LeaveRequestRepository;
import com.hrms.leave.repository.LeaveTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class EmployeeService {

    private final EmployeeRepository repo;
    private final DepartmentRepository departmentRepo;
    private final LeaveRequestRepository leaveRequestRepo;
    private final LeaveTypeRepository leaveTypeRepo;
    private final AttendanceRepository attendanceRepo;

    public EmployeeService(EmployeeRepository repo, DepartmentRepository departmentRepo,
                           LeaveRequestRepository leaveRequestRepo, LeaveTypeRepository leaveTypeRepo,
                           AttendanceRepository attendanceRepo) {
        this.repo = repo;
        this.departmentRepo = departmentRepo;
        this.leaveRequestRepo = leaveRequestRepo;
        this.leaveTypeRepo = leaveTypeRepo;
        this.attendanceRepo = attendanceRepo;
    }

    @Transactional(readOnly = true)
    public List<EmployeeDto.Response> findAll(String q, Long departmentId, EmployeeStatus status) {
        String term = q == null ? "" : q.trim().toLowerCase();
        return repo.findAll().stream()
                .filter(e -> departmentId == null || e.getDepartment().getId().equals(departmentId))
                .filter(e -> status == null || e.getStatus() == status)
                .filter(e -> term.isEmpty()
                        || e.getFullName().toLowerCase().contains(term)
                        || e.getEmployeeCode().toLowerCase().contains(term)
                        || e.getEmail().toLowerCase().contains(term))
                .sorted(Comparator.comparing(Employee::getEmployeeCode, String.CASE_INSENSITIVE_ORDER))
                .map(EmployeeDto.Response::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public EmployeeDto.Response findById(Long id) {
        return EmployeeDto.Response.from(find(id));
    }

    public EmployeeDto.Response create(EmployeeDto.Request r) {
        checkUnique(r, null);
        Department dept = department(r.departmentId());
        if (!dept.isActive()) {
            throw new BusinessRuleException("departmentId", "Cannot add an employee to an inactive department");
        }
        Employee e = new Employee();
        apply(e, r, dept);
        return EmployeeDto.Response.from(repo.save(e));
    }

    public EmployeeDto.Response update(Long id, EmployeeDto.Request r) {
        Employee e = find(id);
        checkUnique(r, id);
        Department dept = department(r.departmentId());
        boolean departmentChanged = !dept.getId().equals(e.getDepartment().getId());
        if (departmentChanged && !dept.isActive()) {
            throw new BusinessRuleException("departmentId", "Cannot move an employee to an inactive department");
        }
        if (r.status() == EmployeeStatus.INACTIVE && e.getStatus() == EmployeeStatus.ACTIVE) {
            long pending = leaveRequestRepo.countByEmployeeIdAndStatus(id, LeaveStatus.PENDING);
            if (pending > 0) {
                throw new BusinessRuleException("status", "Cannot deactivate: the employee has " + pending
                        + " PENDING leave request(s). Review or cancel them first.");
            }
        }
        apply(e, r, dept);
        return EmployeeDto.Response.from(repo.save(e));
    }

    public void delete(Long id) {
        Employee e = find(id);
        if (leaveRequestRepo.existsByEmployeeId(id) || attendanceRepo.existsByEmployeeId(id)) {
            throw new ConflictException(null, "Employee has leave or attendance history and cannot be deleted. "
                    + "Set the status to INACTIVE instead.");
        }
        repo.delete(e);
    }

    /** Remaining balance for every active leave type in the given calendar year. */
    @Transactional(readOnly = true)
    public List<EmployeeDto.LeaveBalance> leaveBalance(Long id, Integer year) {
        find(id);
        int y = year == null ? LocalDate.now().getYear() : year;
        List<LeaveRequest> requests = leaveRequestRepo.findByEmployeeIdAndFromDateBetween(
                id, LocalDate.of(y, 1, 1), LocalDate.of(y, 12, 31));
        return leaveTypeRepo.findAll().stream()
                .filter(LeaveType::isActive)
                .sorted(Comparator.comparing(LeaveType::getLeaveName, String.CASE_INSENSITIVE_ORDER))
                .map(t -> {
                    BigDecimal used = sum(requests, t, LeaveStatus.APPROVED);
                    BigDecimal pending = sum(requests, t, LeaveStatus.PENDING);
                    BigDecimal remaining = t.getAnnualQuota().subtract(used).subtract(pending);
                    return new EmployeeDto.LeaveBalance(t.getId(), t.getLeaveCode(), t.getLeaveName(),
                            t.getAnnualQuota(), used, pending, remaining);
                })
                .toList();
    }

    private BigDecimal sum(List<LeaveRequest> requests, LeaveType type, LeaveStatus status) {
        return requests.stream()
                .filter(r -> r.getStatus() == status && r.getLeaveType().getId().equals(type.getId()))
                .map(LeaveRequest::getTotalDays)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Employee find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private Department department(Long id) {
        return departmentRepo.findById(id)
                .orElseThrow(() -> new BusinessRuleException("departmentId", "Selected department does not exist"));
    }

    private void checkUnique(EmployeeDto.Request r, Long id) {
        String code = r.employeeCode().trim().toUpperCase();
        String email = r.email().trim().toLowerCase();
        boolean codeTaken = id == null ? repo.existsByEmployeeCodeIgnoreCase(code)
                : repo.existsByEmployeeCodeIgnoreCaseAndIdNot(code, id);
        if (codeTaken) {
            throw new ConflictException("employeeCode", "Employee code '" + code + "' already exists");
        }
        boolean emailTaken = id == null ? repo.existsByEmailIgnoreCase(email)
                : repo.existsByEmailIgnoreCaseAndIdNot(email, id);
        if (emailTaken) {
            throw new ConflictException("email", "Email '" + email + "' is already registered");
        }
    }

    private void apply(Employee e, EmployeeDto.Request r, Department dept) {
        e.setEmployeeCode(r.employeeCode().trim().toUpperCase());
        e.setFirstName(r.firstName().trim());
        e.setLastName(r.lastName().trim());
        e.setEmail(r.email().trim().toLowerCase());
        e.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        e.setDesignation(r.designation().trim());
        e.setJoiningDate(r.joiningDate());
        e.setDepartment(dept);
        e.setStatus(r.status());
    }
}

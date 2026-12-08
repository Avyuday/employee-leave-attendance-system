package com.hrms.leave.service;

import com.hrms.leave.dto.LeaveRequestDto;
import com.hrms.leave.entity.Employee;
import com.hrms.leave.entity.EmployeeStatus;
import com.hrms.leave.entity.LeaveRequest;
import com.hrms.leave.entity.LeaveStatus;
import com.hrms.leave.entity.LeaveType;
import com.hrms.leave.exception.BusinessRuleException;
import com.hrms.leave.exception.ConflictException;
import com.hrms.leave.exception.ResourceNotFoundException;
import com.hrms.leave.repository.EmployeeRepository;
import com.hrms.leave.repository.LeaveRequestRepository;
import com.hrms.leave.repository.LeaveTypeRepository;
import com.hrms.leave.util.WorkingDays;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * All leave business rules live here (never in controllers):
 *  - employee must be ACTIVE and leave type must be active
 *  - dates: toDate >= fromDate, not before joining date, inside one calendar year, at least one working day
 *  - no overlap with another PENDING/APPROVED request of the same employee   (409)
 *  - capacity: used + pending + requested <= annual quota of the leave type    (422)
 *  - status flow: PENDING -> APPROVED/REJECTED/CANCELLED, APPROVED -> CANCELLED (422)
 *  - APPROVED requests cannot be deleted - cancel them instead                  (422)
 */
@Service
@Transactional
public class LeaveRequestService {

    private static final Set<LeaveStatus> ACTIVE_STATUSES = EnumSet.of(LeaveStatus.PENDING, LeaveStatus.APPROVED);

    private static final Map<LeaveStatus, Set<LeaveStatus>> ALLOWED_TRANSITIONS = Map.of(
            LeaveStatus.PENDING, EnumSet.of(LeaveStatus.APPROVED, LeaveStatus.REJECTED, LeaveStatus.CANCELLED),
            LeaveStatus.APPROVED, EnumSet.of(LeaveStatus.CANCELLED),
            LeaveStatus.REJECTED, EnumSet.noneOf(LeaveStatus.class),
            LeaveStatus.CANCELLED, EnumSet.noneOf(LeaveStatus.class));

    private final LeaveRequestRepository repo;
    private final EmployeeRepository employeeRepo;
    private final LeaveTypeRepository leaveTypeRepo;

    public LeaveRequestService(LeaveRequestRepository repo, EmployeeRepository employeeRepo,
                               LeaveTypeRepository leaveTypeRepo) {
        this.repo = repo;
        this.employeeRepo = employeeRepo;
        this.leaveTypeRepo = leaveTypeRepo;
    }

    @Transactional(readOnly = true)
    public List<LeaveRequestDto.Response> findAll(Long employeeId, Long leaveTypeId, LeaveStatus status) {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "fromDate")).stream()
                .filter(r -> employeeId == null || r.getEmployee().getId().equals(employeeId))
                .filter(r -> leaveTypeId == null || r.getLeaveType().getId().equals(leaveTypeId))
                .filter(r -> status == null || r.getStatus() == status)
                .map(LeaveRequestDto.Response::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public LeaveRequestDto.Response findById(Long id) {
        return LeaveRequestDto.Response.from(find(id));
    }

    public LeaveRequestDto.Response create(LeaveRequestDto.Request r) {
        Employee employee = employee(r.employeeId());
        LeaveType type = leaveType(r.leaveTypeId());
        BigDecimal days = validateAndCalculate(employee, type, r.fromDate(), r.toDate(), null);

        LeaveRequest lr = new LeaveRequest();
        lr.setEmployee(employee);
        lr.setLeaveType(type);
        lr.setFromDate(r.fromDate());
        lr.setToDate(r.toDate());
        lr.setTotalDays(days);
        lr.setReason(r.reason().trim());
        lr.setStatus(LeaveStatus.PENDING);
        return LeaveRequestDto.Response.from(repo.save(lr));
    }

    /** Edit the details of a request - only allowed while it is still PENDING. */
    public LeaveRequestDto.Response update(Long id, LeaveRequestDto.Request r) {
        LeaveRequest lr = find(id);
        if (lr.getStatus() != LeaveStatus.PENDING) {
            throw new BusinessRuleException("status", "Only PENDING requests can be edited (current status: "
                    + lr.getStatus() + ")");
        }
        Employee employee = employee(r.employeeId());
        LeaveType type = leaveType(r.leaveTypeId());
        BigDecimal days = validateAndCalculate(employee, type, r.fromDate(), r.toDate(), id);

        lr.setEmployee(employee);
        lr.setLeaveType(type);
        lr.setFromDate(r.fromDate());
        lr.setToDate(r.toDate());
        lr.setTotalDays(days);
        lr.setReason(r.reason().trim());
        return LeaveRequestDto.Response.from(repo.save(lr));
    }

    /** Approve / reject / cancel. */
    public LeaveRequestDto.Response updateStatus(Long id, LeaveRequestDto.StatusRequest s) {
        LeaveRequest lr = find(id);
        LeaveStatus target = s.status();
        if (!ALLOWED_TRANSITIONS.get(lr.getStatus()).contains(target)) {
            throw new BusinessRuleException("status", "Cannot change status from " + lr.getStatus() + " to " + target);
        }
        boolean isReview = target == LeaveStatus.APPROVED || target == LeaveStatus.REJECTED;
        if (isReview && (s.reviewedBy() == null || s.reviewedBy().isBlank())) {
            throw new BusinessRuleException("reviewedBy", "Reviewer name is required to approve or reject");
        }
        if (target == LeaveStatus.REJECTED && (s.reviewRemarks() == null || s.reviewRemarks().isBlank())) {
            throw new BusinessRuleException("reviewRemarks", "Remarks are required when rejecting a request");
        }
        if (target == LeaveStatus.APPROVED) {
            // re-check everything at approval time (employee may be inactive now, balance may have changed)
            validateAndCalculate(lr.getEmployee(), lr.getLeaveType(), lr.getFromDate(), lr.getToDate(), id);
        }
        lr.setStatus(target);
        if (isReview) {
            lr.setReviewedBy(s.reviewedBy().trim());
        }
        if (s.reviewRemarks() != null && !s.reviewRemarks().isBlank()) {
            lr.setReviewRemarks(s.reviewRemarks().trim());
        }
        return LeaveRequestDto.Response.from(repo.save(lr));
    }

    public void delete(Long id) {
        LeaveRequest lr = find(id);
        if (lr.getStatus() == LeaveStatus.APPROVED) {
            throw new BusinessRuleException("status",
                    "An APPROVED request cannot be deleted. Cancel it instead so the history is kept.");
        }
        repo.delete(lr);
    }

    // ------------------------------------------------------------------ rules

    /**
     * Runs every rule and returns the number of working days (Mon-Fri) requested.
     * excludeId = the request being edited/approved, so it does not clash with itself.
     */
    private BigDecimal validateAndCalculate(Employee employee, LeaveType type,
                                            LocalDate from, LocalDate to, Long excludeId) {
        if (employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("employeeId", "Inactive employees cannot take leave");
        }
        if (!type.isActive()) {
            throw new BusinessRuleException("leaveTypeId", "Leave type '" + type.getLeaveName() + "' is inactive");
        }
        if (to.isBefore(from)) {
            throw new BusinessRuleException("toDate", "To date cannot be before from date");
        }
        if (from.isBefore(employee.getJoiningDate())) {
            throw new BusinessRuleException("fromDate", "Leave cannot start before the joining date ("
                    + employee.getJoiningDate() + ")");
        }
        if (from.getYear() != to.getYear()) {
            throw new BusinessRuleException("toDate",
                    "A request cannot span two calendar years. Submit one request per year.");
        }
        int workingDays = WorkingDays.count(from, to);
        if (workingDays == 0) {
            throw new BusinessRuleException("fromDate", "The selected dates contain no working days (Mon-Fri)");
        }
        BigDecimal requested = BigDecimal.valueOf(workingDays);

        // duplicate / overlapping active request  -> 409
        List<LeaveRequest> overlaps = repo
                .findByEmployeeIdAndStatusInAndFromDateLessThanEqualAndToDateGreaterThanEqual(
                        employee.getId(), ACTIVE_STATUSES, to, from)
                .stream()
                .filter(x -> !x.getId().equals(excludeId))
                .toList();
        if (!overlaps.isEmpty()) {
            LeaveRequest clash = overlaps.get(0);
            throw new ConflictException("fromDate", "Dates overlap with " + clash.getStatus() + " request #"
                    + clash.getId() + " (" + clash.getFromDate() + " to " + clash.getToDate() + ")");
        }

        // capacity check -> 422
        int year = from.getYear();
        BigDecimal alreadyBooked = repo
                .findByEmployeeIdAndLeaveTypeIdAndStatusInAndFromDateBetween(
                        employee.getId(), type.getId(), ACTIVE_STATUSES,
                        LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31))
                .stream()
                .filter(x -> !x.getId().equals(excludeId))
                .map(LeaveRequest::getTotalDays)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (alreadyBooked.add(requested).compareTo(type.getAnnualQuota()) > 0) {
            BigDecimal remaining = type.getAnnualQuota().subtract(alreadyBooked);
            throw new BusinessRuleException("toDate", "Insufficient " + type.getLeaveName() + " balance for " + year
                    + ": quota " + type.getAnnualQuota().stripTrailingZeros().toPlainString()
                    + ", already booked " + alreadyBooked.stripTrailingZeros().toPlainString()
                    + ", remaining " + remaining.stripTrailingZeros().toPlainString()
                    + ", requested " + requested.toPlainString());
        }
        return requested;
    }

    private LeaveRequest find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Leave request", id));
    }

    private Employee employee(Long id) {
        return employeeRepo.findById(id)
                .orElseThrow(() -> new BusinessRuleException("employeeId", "Selected employee does not exist"));
    }

    private LeaveType leaveType(Long id) {
        return leaveTypeRepo.findById(id)
                .orElseThrow(() -> new BusinessRuleException("leaveTypeId", "Selected leave type does not exist"));
    }
}

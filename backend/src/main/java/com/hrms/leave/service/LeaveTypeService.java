package com.hrms.leave.service;

import com.hrms.leave.dto.LeaveTypeDto;
import com.hrms.leave.entity.LeaveType;
import com.hrms.leave.exception.ConflictException;
import com.hrms.leave.exception.ResourceNotFoundException;
import com.hrms.leave.repository.LeaveRequestRepository;
import com.hrms.leave.repository.LeaveTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class LeaveTypeService {

    private final LeaveTypeRepository repo;
    private final LeaveRequestRepository leaveRequestRepo;

    public LeaveTypeService(LeaveTypeRepository repo, LeaveRequestRepository leaveRequestRepo) {
        this.repo = repo;
        this.leaveRequestRepo = leaveRequestRepo;
    }

    @Transactional(readOnly = true)
    public List<LeaveTypeDto.Response> findAll(String q, Boolean active) {
        String term = q == null ? "" : q.trim().toLowerCase();
        return repo.findAll().stream()
                .filter(t -> active == null || t.isActive() == active)
                .filter(t -> term.isEmpty()
                        || t.getLeaveName().toLowerCase().contains(term)
                        || t.getLeaveCode().toLowerCase().contains(term))
                .sorted(Comparator.comparing(LeaveType::getLeaveName, String.CASE_INSENSITIVE_ORDER))
                .map(LeaveTypeDto.Response::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public LeaveTypeDto.Response findById(Long id) {
        return LeaveTypeDto.Response.from(find(id));
    }

    public LeaveTypeDto.Response create(LeaveTypeDto.Request r) {
        String code = r.leaveCode().trim().toUpperCase();
        if (repo.existsByLeaveCodeIgnoreCase(code)) {
            throw new ConflictException("leaveCode", "Leave code '" + code + "' already exists");
        }
        LeaveType t = new LeaveType();
        apply(t, r, code);
        return LeaveTypeDto.Response.from(repo.save(t));
    }

    public LeaveTypeDto.Response update(Long id, LeaveTypeDto.Request r) {
        LeaveType t = find(id);
        String code = r.leaveCode().trim().toUpperCase();
        if (repo.existsByLeaveCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("leaveCode", "Leave code '" + code + "' already exists");
        }
        apply(t, r, code);
        return LeaveTypeDto.Response.from(repo.save(t));
    }

    public void delete(Long id) {
        LeaveType t = find(id);
        if (leaveRequestRepo.existsByLeaveTypeId(id)) {
            throw new ConflictException(null,
                    "Leave type is used by existing leave requests and cannot be deleted. Mark it inactive instead.");
        }
        repo.delete(t);
    }

    private LeaveType find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Leave type", id));
    }

    private void apply(LeaveType t, LeaveTypeDto.Request r, String code) {
        t.setLeaveCode(code);
        t.setLeaveName(r.leaveName().trim());
        t.setAnnualQuota(r.annualQuota());
        t.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        t.setActive(r.active() == null || r.active());
    }
}

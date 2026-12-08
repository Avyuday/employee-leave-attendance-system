package com.hrms.leave.service;

import com.hrms.leave.dto.DepartmentDto;
import com.hrms.leave.entity.Department;
import com.hrms.leave.entity.EmployeeStatus;
import com.hrms.leave.exception.BusinessRuleException;
import com.hrms.leave.exception.ConflictException;
import com.hrms.leave.exception.ResourceNotFoundException;
import com.hrms.leave.repository.DepartmentRepository;
import com.hrms.leave.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class DepartmentService {

    private final DepartmentRepository repo;
    private final EmployeeRepository employeeRepo;

    public DepartmentService(DepartmentRepository repo, EmployeeRepository employeeRepo) {
        this.repo = repo;
        this.employeeRepo = employeeRepo;
    }

    @Transactional(readOnly = true)
    public List<DepartmentDto.Response> findAll(String q, Boolean active) {
        List<Department> list;
        if (q == null || q.isBlank()) {
            list = repo.findAll();
        } else {
            String term = q.trim();
            list = repo.findByDepartmentNameContainingIgnoreCaseOrDepartmentCodeContainingIgnoreCaseOrLocationContainingIgnoreCase(
                    term, term, term);
        }
        return list.stream()
                .filter(d -> active == null || d.isActive() == active)
                .sorted(Comparator.comparing(Department::getDepartmentName, String.CASE_INSENSITIVE_ORDER))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentDto.Response findById(Long id) {
        return toResponse(find(id));
    }

    public DepartmentDto.Response create(DepartmentDto.Request r) {
        String code = r.departmentCode().trim().toUpperCase();
        if (repo.existsByDepartmentCodeIgnoreCase(code)) {
            throw new ConflictException("departmentCode", "Department code '" + code + "' already exists");
        }
        Department d = new Department();
        apply(d, r, code);
        return toResponse(repo.save(d));
    }

    public DepartmentDto.Response update(Long id, DepartmentDto.Request r) {
        Department d = find(id);
        String code = r.departmentCode().trim().toUpperCase();
        if (repo.existsByDepartmentCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("departmentCode", "Department code '" + code + "' already exists");
        }
        boolean willBeActive = r.active() == null || r.active();
        if (!willBeActive && d.isActive()) {
            long activeEmployees = employeeRepo.countByDepartmentIdAndStatus(id, EmployeeStatus.ACTIVE);
            if (activeEmployees > 0) {
                throw new BusinessRuleException("active", "Cannot deactivate: " + activeEmployees
                        + " active employee(s) still belong to this department. Move or deactivate them first.");
            }
        }
        apply(d, r, code);
        return toResponse(repo.save(d));
    }

    public void delete(Long id) {
        Department d = find(id);
        long employees = employeeRepo.countByDepartmentId(id);
        if (employees > 0) {
            throw new ConflictException(null, "Department has " + employees
                    + " employee(s) and cannot be deleted. Deactivate it instead.");
        }
        repo.delete(d);
    }

    private Department find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private void apply(Department d, DepartmentDto.Request r, String code) {
        d.setDepartmentCode(code);
        d.setDepartmentName(r.departmentName().trim());
        d.setLocation(r.location().trim());
        d.setActive(r.active() == null || r.active());
    }

    private DepartmentDto.Response toResponse(Department d) {
        return DepartmentDto.Response.from(d, employeeRepo.countByDepartmentId(d.getId()));
    }
}

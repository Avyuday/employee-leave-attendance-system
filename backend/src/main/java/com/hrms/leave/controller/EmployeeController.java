package com.hrms.leave.controller;

import com.hrms.leave.dto.EmployeeDto;
import com.hrms.leave.entity.EmployeeStatus;
import com.hrms.leave.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService service;

    public EmployeeController(EmployeeService service) {
        this.service = service;
    }

    @GetMapping
    public List<EmployeeDto.Response> list(@RequestParam(required = false) String q,
                                           @RequestParam(required = false) Long departmentId,
                                           @RequestParam(required = false) EmployeeStatus status) {
        return service.findAll(q, departmentId, status);
    }

    @GetMapping("/{id}")
    public EmployeeDto.Response get(@PathVariable Long id) {
        return service.findById(id);
    }

    @GetMapping("/{id}/leave-balance")
    public List<EmployeeDto.LeaveBalance> leaveBalance(@PathVariable Long id,
                                                       @RequestParam(required = false) Integer year) {
        return service.leaveBalance(id, year);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmployeeDto.Response create(@Valid @RequestBody EmployeeDto.Request request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public EmployeeDto.Response update(@PathVariable Long id, @Valid @RequestBody EmployeeDto.Request request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

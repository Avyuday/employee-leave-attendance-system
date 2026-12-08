package com.hrms.leave.controller;

import com.hrms.leave.dto.ReportDto;
import com.hrms.leave.service.ReportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService service;

    public ReportController(ReportService service) {
        this.service = service;
    }

    @GetMapping("/dashboard")
    public ReportDto.Dashboard dashboard() {
        return service.dashboard();
    }

    @GetMapping("/monthly")
    public List<ReportDto.MonthlySummary> monthly(@RequestParam(required = false) Integer year,
                                                  @RequestParam(required = false) Integer month,
                                                  @RequestParam(required = false) Long employeeId,
                                                  @RequestParam(required = false) Long departmentId) {
        return service.monthly(year, month, employeeId, departmentId);
    }
}

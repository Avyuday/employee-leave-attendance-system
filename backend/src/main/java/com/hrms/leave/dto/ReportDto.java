package com.hrms.leave.dto;

import java.util.List;
import java.util.Map;

public final class ReportDto {

    private ReportDto() { }

    public record Dashboard(long totalEmployees, long activeEmployees, long totalDepartments,
                            long pendingLeaveRequests, long employeesOnLeaveToday, long presentToday,
                            Map<String, Long> attendanceThisMonth,
                            Map<String, Long> leaveRequestsByStatus,
                            List<LeaveRequestDto.Response> pendingQueue,
                            List<LeaveRequestDto.Response> upcomingLeaves) {
    }

    /** One row of the employee-wise monthly attendance and leave summary. */
    public record MonthlySummary(Long employeeId, String employeeCode, String employeeName, String departmentName,
                                 long presentDays, long halfDays, long absentDays, long onLeaveDays,
                                 long approvedLeaveDays) {
    }
}

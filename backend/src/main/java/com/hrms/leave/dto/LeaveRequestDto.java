package com.hrms.leave.dto;

import com.hrms.leave.entity.LeaveRequest;
import com.hrms.leave.entity.LeaveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class LeaveRequestDto {

    private LeaveRequestDto() { }

    /** Create / edit a PENDING request. totalDays is calculated by the server. */
    public record Request(
            @NotNull(message = "Employee is required")
            Long employeeId,

            @NotNull(message = "Leave type is required")
            Long leaveTypeId,

            @NotNull(message = "From date is required")
            LocalDate fromDate,

            @NotNull(message = "To date is required")
            LocalDate toDate,

            @NotBlank(message = "Reason is required")
            @Size(min = 5, max = 500, message = "Reason must be 5-500 characters")
            String reason) {
    }

    /** Review / status change: PENDING -> APPROVED | REJECTED | CANCELLED, APPROVED -> CANCELLED. */
    public record StatusRequest(
            @NotNull(message = "Status is required")
            LeaveStatus status,

            @Size(max = 100, message = "Reviewer name must be at most 100 characters")
            String reviewedBy,

            @Size(max = 255, message = "Remarks must be at most 255 characters")
            String reviewRemarks) {
    }

    public record Response(Long id, Long employeeId, String employeeCode, String employeeName,
                           Long leaveTypeId, String leaveTypeName, LocalDate fromDate, LocalDate toDate,
                           BigDecimal totalDays, String reason, LeaveStatus status,
                           String reviewedBy, String reviewRemarks) {

        public static Response from(LeaveRequest r) {
            return new Response(r.getId(), r.getEmployee().getId(), r.getEmployee().getEmployeeCode(),
                    r.getEmployee().getFullName(), r.getLeaveType().getId(), r.getLeaveType().getLeaveName(),
                    r.getFromDate(), r.getToDate(), r.getTotalDays(), r.getReason(), r.getStatus(),
                    r.getReviewedBy(), r.getReviewRemarks());
        }
    }
}

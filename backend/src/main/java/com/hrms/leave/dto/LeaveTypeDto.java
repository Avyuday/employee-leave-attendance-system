package com.hrms.leave.dto;

import com.hrms.leave.entity.LeaveType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class LeaveTypeDto {

    private LeaveTypeDto() { }

    public record Request(
            @NotBlank(message = "Leave code is required")
            @Pattern(regexp = "^[A-Za-z0-9_-]{2,10}$",
                    message = "Code must be 2-10 letters, digits, hyphen or underscore")
            String leaveCode,

            @NotBlank(message = "Leave name is required")
            @Size(min = 2, max = 100, message = "Name must be 2-100 characters")
            String leaveName,

            @NotNull(message = "Annual quota is required")
            @DecimalMin(value = "1", message = "Annual quota must be at least 1 day")
            @DecimalMax(value = "365", message = "Annual quota cannot exceed 365 days")
            BigDecimal annualQuota,

            @Size(max = 255, message = "Description must be at most 255 characters")
            String description,

            Boolean active) {
    }

    public record Response(Long id, String leaveCode, String leaveName, BigDecimal annualQuota,
                           String description, boolean active) {

        public static Response from(LeaveType t) {
            return new Response(t.getId(), t.getLeaveCode(), t.getLeaveName(), t.getAnnualQuota(),
                    t.getDescription(), t.isActive());
        }
    }
}

package com.hrms.leave.dto;

import com.hrms.leave.entity.Employee;
import com.hrms.leave.entity.EmployeeStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class EmployeeDto {

    private EmployeeDto() { }

    public record Request(
            @NotBlank(message = "Employee code is required")
            @Pattern(regexp = "^[A-Za-z0-9-]{3,20}$",
                    message = "Code must be 3-20 letters, digits or hyphens")
            String employeeCode,

            @NotBlank(message = "First name is required")
            @Pattern(regexp = "^[A-Za-z .'-]{1,50}$", message = "First name may contain letters only (max 50)")
            String firstName,

            @NotBlank(message = "Last name is required")
            @Pattern(regexp = "^[A-Za-z .'-]{1,50}$", message = "Last name may contain letters only (max 50)")
            String lastName,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 100, message = "Email must be at most 100 characters")
            String email,

            @Pattern(regexp = "^$|^\\+?[0-9]{10,15}$", message = "Phone must be 10-15 digits (optional leading +)")
            String phone,

            @NotBlank(message = "Designation is required")
            @Size(max = 100, message = "Designation must be at most 100 characters")
            String designation,

            @NotNull(message = "Joining date is required")
            @PastOrPresent(message = "Joining date cannot be in the future")
            LocalDate joiningDate,

            @NotNull(message = "Department is required")
            Long departmentId,

            @NotNull(message = "Status is required")
            EmployeeStatus status) {
    }

    public record Response(Long id, String employeeCode, String firstName, String lastName, String fullName,
                           String email, String phone, String designation, LocalDate joiningDate,
                           Long departmentId, String departmentName, EmployeeStatus status) {

        public static Response from(Employee e) {
            return new Response(e.getId(), e.getEmployeeCode(), e.getFirstName(), e.getLastName(),
                    e.getFullName(), e.getEmail(), e.getPhone(), e.getDesignation(), e.getJoiningDate(),
                    e.getDepartment().getId(), e.getDepartment().getDepartmentName(), e.getStatus());
        }
    }

    /** Leave balance of one employee for one leave type in one calendar year. */
    public record LeaveBalance(Long leaveTypeId, String leaveCode, String leaveName, BigDecimal annualQuota,
                               BigDecimal used, BigDecimal pending, BigDecimal remaining) {
    }
}

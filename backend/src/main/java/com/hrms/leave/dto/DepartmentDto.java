package com.hrms.leave.dto;

import com.hrms.leave.entity.Department;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class DepartmentDto {

    private DepartmentDto() { }

    public record Request(
            @NotBlank(message = "Department code is required")
            @Pattern(regexp = "^[A-Za-z0-9_-]{2,20}$",
                    message = "Code must be 2-20 letters, digits, hyphen or underscore")
            String departmentCode,

            @NotBlank(message = "Department name is required")
            @Size(min = 2, max = 100, message = "Name must be 2-100 characters")
            String departmentName,

            @NotBlank(message = "Location is required")
            @Size(max = 150, message = "Location must be at most 150 characters")
            String location,

            Boolean active) {
    }

    public record Response(Long id, String departmentCode, String departmentName,
                           String location, boolean active, long employeeCount) {

        public static Response from(Department d, long employeeCount) {
            return new Response(d.getId(), d.getDepartmentCode(), d.getDepartmentName(),
                    d.getLocation(), d.isActive(), employeeCount);
        }
    }
}

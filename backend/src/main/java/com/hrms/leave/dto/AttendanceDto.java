package com.hrms.leave.dto;

import com.hrms.leave.entity.Attendance;
import com.hrms.leave.entity.AttendanceStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public final class AttendanceDto {

    private AttendanceDto() { }

    public record Request(
            @NotNull(message = "Employee is required")
            Long employeeId,

            @NotNull(message = "Attendance date is required")
            @PastOrPresent(message = "Attendance date cannot be in the future")
            LocalDate attendanceDate,

            LocalTime checkIn,

            LocalTime checkOut,

            @NotNull(message = "Attendance status is required")
            AttendanceStatus attendanceStatus,

            @Size(max = 255, message = "Remarks must be at most 255 characters")
            String remarks) {
    }

    public record Response(Long id, Long employeeId, String employeeCode, String employeeName,
                           LocalDate attendanceDate, LocalTime checkIn, LocalTime checkOut,
                           AttendanceStatus attendanceStatus, String remarks) {

        public static Response from(Attendance a) {
            return new Response(a.getId(), a.getEmployee().getId(), a.getEmployee().getEmployeeCode(),
                    a.getEmployee().getFullName(), a.getAttendanceDate(), a.getCheckIn(), a.getCheckOut(),
                    a.getAttendanceStatus(), a.getRemarks());
        }
    }
}

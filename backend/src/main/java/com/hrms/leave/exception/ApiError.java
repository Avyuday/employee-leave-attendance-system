package com.hrms.leave.exception;

import java.time.LocalDateTime;
import java.util.Map;

/** The single JSON error shape returned by every failing endpoint. */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors) {
}

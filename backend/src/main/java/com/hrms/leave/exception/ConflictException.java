package com.hrms.leave.exception;

import org.springframework.http.HttpStatus;

/** 409 - duplicate value, overlapping dates, or a record that still has dependants. */
public class ConflictException extends ApiException {
    public ConflictException(String field, String message) {
        super(HttpStatus.CONFLICT, field, message);
    }
}

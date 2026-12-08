package com.hrms.leave.exception;

import org.springframework.http.HttpStatus;

/** 404 - the requested record does not exist. */
public class ResourceNotFoundException extends ApiException {
    public ResourceNotFoundException(String resource, Long id) {
        super(HttpStatus.NOT_FOUND, null, resource + " not found with id " + id);
    }
}

package com.hrms.leave.exception;

import org.springframework.http.HttpStatus;

/** 422 - the request is well-formed but breaks a business rule (balance, dates, status flow ...). */
public class BusinessRuleException extends ApiException {
    public BusinessRuleException(String field, String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, field, message);
    }
}

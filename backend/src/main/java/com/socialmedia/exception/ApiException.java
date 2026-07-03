package com.socialmedia.exception;

import com.socialmedia.dto.Dtos;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Throwable API error with an HTTP status, plus the global handler that renders errors as JSON. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }

    public static ApiException notFound(String message) { return new ApiException(HttpStatus.NOT_FOUND, message); }
    public static ApiException badRequest(String message) { return new ApiException(HttpStatus.BAD_REQUEST, message); }
    public static ApiException forbidden(String message) { return new ApiException(HttpStatus.FORBIDDEN, message); }

    @RestControllerAdvice
    public static class GlobalExceptionHandler {

        @ExceptionHandler(ApiException.class)
        public ResponseEntity<Dtos.ErrorResponse> handleApi(ApiException e) {
            return ResponseEntity.status(e.getStatus()).body(new Dtos.ErrorResponse(e.getMessage()));
        }

        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<Dtos.ErrorResponse> handleValidation(MethodArgumentNotValidException e) {
            String msg = e.getBindingResult().getFieldErrors().stream()
                    .map(f -> f.getField() + ": " + f.getDefaultMessage())
                    .findFirst().orElse("Validation failed");
            return ResponseEntity.badRequest().body(new Dtos.ErrorResponse(msg));
        }
    }
}

package com.example.myproject.controller;

import com.example.myproject.dto.AuthResponse;
import com.example.myproject.dto.LoginRequest;
import com.example.myproject.dto.RegisterRequest;
import com.example.myproject.model.User;
import com.example.myproject.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService service;

    public AuthController(UserService service) {
        this.service = service;
    }

    // ✅ REGISTER
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest req) {
        User u = service.register(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new AuthResponse(
                        "Account created",
                        u.getUsername(),
                        u.getEmail()
                ));
    }

    // ✅ LOGIN (clean, single responsibility)
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest req) {
        User u = service.login(req);
        return ResponseEntity.ok(
                new AuthResponse(
                        "Login successful",
                        u.getUsername(),
                        u.getEmail()
                )
        );
    }

    // ✅ Controlled client-friendly error handling
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<AuthResponse> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new AuthResponse(ex.getMessage()));
    }
}

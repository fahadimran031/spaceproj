package com.example.myproject.dto;

public class AuthResponse {
    private String message;
    private String username;
    private String email;

    public AuthResponse(String message) { this.message = message; }
    public AuthResponse(String message, String username, String email) {
        this.message = message; this.username = username; this.email = email;
    }
    public String getMessage() { return message; }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
}

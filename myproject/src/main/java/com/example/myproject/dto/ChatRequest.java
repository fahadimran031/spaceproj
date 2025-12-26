package com.example.myproject.dto;

public class ChatRequest {
    private String user;    // "guest" from your FE; not used by BE, but kept for shape
    private String message; // user's prompt

    public ChatRequest() {}

    public String getUser() { return user; }
    public void setUser(String user) { this.user = user; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}

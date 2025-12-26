package com.example.myproject.controller;

import com.example.myproject.dto.ChatRequest;
import com.example.myproject.service.ChatService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    // ✅ POST /api/chat
    @PostMapping(
        value = "/chat",
        consumes = MediaType.APPLICATION_JSON_VALUE,
        produces = MediaType.TEXT_PLAIN_VALUE
    )
    public ResponseEntity<String> chat(@RequestBody ChatRequest req) {
        String prompt = req.getMessage() != null ? req.getMessage().trim() : "";

        if (prompt.isEmpty()) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Message cannot be empty.");
        }

        String reply = chatService.getReply(prompt);
        return ResponseEntity.ok(reply);
    }

    // ✅ POST /api/chat/reset (dev helper)
    @PostMapping(value = "/chat/reset", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> reset() {
        chatService.resetConversation();
        return ResponseEntity.ok("ok");
    }

    // ✅ GET /api/health
    @GetMapping("/health")
    public String health() {
        return "ok";
    }
}

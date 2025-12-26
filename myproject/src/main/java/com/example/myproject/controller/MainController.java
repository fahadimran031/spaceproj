package com.example.myproject.controller;

import com.example.myproject.model.User;
import com.example.myproject.repository.UserRepository;
import com.example.myproject.service.ChatService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping(
        path = "/api",
        produces = MediaType.APPLICATION_JSON_VALUE
)
@CrossOrigin(
        origins = "http://localhost:5173",
        allowCredentials = "true"
)
public class MainController {

    private final UserRepository userRepo;
    private final ChatService chatService;
    private final org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder passwordEncoder;

    public MainController(
            UserRepository userRepo,
            ChatService chatService,
            org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.chatService = chatService;
        this.passwordEncoder = passwordEncoder;
    }

    /* ---------------- HEALTH ---------------- */

    @GetMapping(value = "/health", produces = MediaType.TEXT_PLAIN_VALUE)
    public String healthText() {
        return "App is up ✅";
    }

    @GetMapping("/health/json")
    public ResponseEntity<HealthResponse> healthJson() {
        return ResponseEntity.ok(new HealthResponse("ok"));
    }

    /* ---------------- AUTH ---------------- */

    @PostMapping(path = "/login-signup", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AuthResponse> auth(
            @Valid @RequestBody AuthRequest req,
            HttpSession session
    ) {
        String action = req.action().trim().toLowerCase();
        String username = req.username().trim();

        if ("signup".equals(action)) {
            if (userRepo.existsByUsername(username)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(AuthResponse.message("Username already exists"));
            }

            if (req.email() == null || req.email().isBlank()) {
                return ResponseEntity.badRequest()
                        .body(AuthResponse.message("Email is required for signup"));
            }

            String hash = passwordEncoder.encode(req.password());
            User saved = userRepo.save(new User(username, hash, req.email()));

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(AuthResponse.success(
                            saved.getUsername(),
                            saved.getEmail(),
                            "Signup successful"
                    ));
        }

        if ("login".equals(action)) {
            Optional<User> optUser = userRepo.findByUsername(username);

            if (optUser.isPresent()
                    && passwordEncoder.matches(req.password(), optUser.get().getPassword())) {

                User user = optUser.get();
                session.setAttribute("USER", user.getUsername());
                session.setAttribute("IS_ADMIN", false);

                return ResponseEntity.ok(AuthResponse.success(
                        user.getUsername(),
                        user.getEmail(),
                        "Login successful"
                ));
            }

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(AuthResponse.message("Invalid credentials"));
        }

        return ResponseEntity.badRequest()
                .body(AuthResponse.message("Invalid action"));
    }

    /* ---------------- USERS ---------------- */

    @GetMapping("/users")
    public ResponseEntity<?> listUsers(HttpSession session) {
        if (session.getAttribute("USER") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Not authenticated"));
        }

        List<Map<String, Object>> users = userRepo.findAll().stream()
                .map(u -> Map.<String, Object>of(
                        "id", u.getId(),
                        "username", u.getUsername(),
                        "email", u.getEmail()
                ))
                .toList();

        return ResponseEntity.ok(Map.of("users", users));
    }

    /* ---------------- CHAT ---------------- */

    @PostMapping(
            path = "/ui/chat",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.TEXT_PLAIN_VALUE
    )
    public ResponseEntity<String> chatUi(
            @Valid @RequestBody ChatRequest data,
            HttpSession session
    ) {
        if (session.getAttribute("USER") == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please log in.");
        }

        String msg = data.message().trim();
        if (msg.isEmpty()) {
            return ResponseEntity.badRequest().body("Message is empty.");
        }

        return ResponseEntity.ok(chatService.streamResponse(msg));
    }

    /* ---------------- RECORDS ---------------- */

    public record AuthRequest(
            @NotBlank String action,
            @NotBlank @Size(min = 3, max = 50) String username,
            @NotBlank @Size(min = 6, max = 200) String password,
            @Email String email
    ) {}

    public record AuthResponse(String message, String username, String email) {
        public static AuthResponse message(String msg) {
            return new AuthResponse(msg, null, null);
        }

        public static AuthResponse success(String username, String email, String msg) {
            return new AuthResponse(msg, username, email);
        }
    }

    public record ChatRequest(@NotBlank String message) {}

    public record HealthResponse(String status) {}
}

package com.example.myproject.service;

import com.example.myproject.dto.LoginRequest;
import com.example.myproject.dto.RegisterRequest;
import com.example.myproject.model.User;
import com.example.myproject.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Objects;

@Service
public class UserService {
    private final UserRepository repo;
    private final BCryptPasswordEncoder encoder;

    public UserService(UserRepository repo, BCryptPasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    public User register(RegisterRequest req) {
        String username = safe(req.getUsername());
        String email = safe(req.getEmail());
        String password = req.getPassword() == null ? "" : req.getPassword().trim();

        if (username.isBlank() || email.isBlank() || password.length() < 6) {
            throw new IllegalArgumentException("Provide username, email and password (min 6 chars).");
        }
        if (repo.existsByUsername(username)) {
            throw new IllegalArgumentException("Username already taken");
        }
        if (repo.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already in use");
        }

        String hash = encoder.encode(password);
        User user = new User(username, hash, email);
        return repo.save(user);
    }

    public User login(LoginRequest req) {
        String username = safe(req.getUsername());
        String raw = req.getPassword() == null ? "" : req.getPassword().trim();

        if (username.isBlank() || raw.isBlank()) {
            throw new IllegalArgumentException("Username and password are required.");
        }

        User user = repo.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Invalid username or password"));

        String stored = Objects.toString(user.getPassword(), "");

        // If stored password looks like a BCrypt hash → validate normally
        if (isBcrypt(stored)) {
            if (!encoder.matches(raw, stored)) {
                throw new IllegalArgumentException("Invalid username or password");
            }
            return user;
        }

        // Legacy fallback: stored password is plain text
        if (stored.equals(raw)) {
            // Upgrade to BCrypt
            user.setPassword(encoder.encode(raw));
            repo.save(user);
            return user;
        }

        throw new IllegalArgumentException("Invalid username or password");
    }

    private static String safe(String s) {
        return s == null ? "" : s.trim();
    }

    private static boolean isBcrypt(String s) {
        // Common BCrypt prefixes: $2a$, $2b$, $2y$
        return s != null && s.startsWith("$2");
    }
}

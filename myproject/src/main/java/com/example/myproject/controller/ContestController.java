package com.example.myproject.controller;

import com.example.myproject.model.ContestEntry;
import com.example.myproject.model.WeeklyWinner;
import com.example.myproject.service.ContestService;
import com.example.myproject.service.FileStorageService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/contest")
@Validated
public class ContestController {

  private static final Logger log = LoggerFactory.getLogger(ContestController.class);

  private final ContestService service;
  private final FileStorageService storage;

  public ContestController(ContestService service, FileStorageService storage) {
    this.service = service;
    this.storage = storage;
  }

  @PostMapping("/entries")
  public ResponseEntity<Map<String, Object>> createEntry(
      @RequestParam @NotBlank String userId,
      @RequestParam @NotBlank String category,
      @RequestParam(required = false) @Size(max = 400) String text,
      @RequestParam(required = false) @Size(max = 512) String imageUrl
  ) {
    String safeText = Optional.ofNullable(text).map(String::trim).orElse("");
    String safeImageUrl = Optional.ofNullable(imageUrl).orElse("");

    ContestEntry e = service.createEntry(userId, category, safeText, safeImageUrl);

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("id", e.getId());
    body.put("userId", e.getUserId());
    body.put("category", e.getCategory());
    body.put("text", Optional.ofNullable(e.getText()).orElse(""));
    body.put("imageUrl", Optional.ofNullable(e.getImageUrl()).orElse(""));
    body.put("reviewed", e.isReviewed());
    body.put("likes", 0L);
    body.put("createdAt", e.getCreatedAt());

    return ResponseEntity.ok(body);
  }

  @GetMapping("/entries")
  public ResponseEntity<List<Map<String, Object>>> listMyEntries(
      @RequestParam String userId,
      @RequestParam(defaultValue = "All") String category,
      @RequestParam(defaultValue = "") String search,
      @RequestParam(defaultValue = "new") String sort
  ) {
    try {
      List<Map<String, Object>> safeList = service.listMyEntries(userId, category, search, sort);
      return ResponseEntity.ok(safeList != null ? safeList : List.of());
    } catch (Exception ex) {
      log.error("GET /api/contest/entries failed: userId={}, category={}, search={}, sort={}",
          userId, category, search, sort, ex);
      return ResponseEntity.status(500).body(List.of(Map.of("error", "Internal Server Error")));
    }
  }

  @PostMapping("/entries/{entryId}/like-toggle")
  public ResponseEntity<Map<String, Object>> toggleLike(
      @PathVariable Long entryId,
      @RequestParam String userId
  ) {
    long count = service.toggleLike(entryId, userId);
    return ResponseEntity.ok(Map.of("likes", count));
  }

  @PostMapping("/upload")
  public ResponseEntity<String> upload(@RequestParam("file") MultipartFile file) throws Exception {
    if (file.isEmpty()) return ResponseEntity.badRequest().body("Empty file");
    return ResponseEntity.ok(storage.save(file));
  }

  @GetMapping("/winners")
  public ResponseEntity<List<WeeklyWinner>> winners() {
    return ResponseEntity.ok(service.listWinners());
  }

  @GetMapping("/winners/current")
  public ResponseEntity<WeeklyWinner> currentWinner() {
    return ResponseEntity.ok(service.currentWinner());
  }

  @PostMapping("/winners")
  public ResponseEntity<?> upsertWinner(
      @RequestHeader("X-Admin-Hash") String adminHash,
      @RequestParam LocalDate weekStart,
      @RequestParam Long winnerEntryId,
      @RequestParam(required = false) Long runnerUp1EntryId,
      @RequestParam(required = false) Long runnerUp2EntryId
  ) {
    if (!service.isAdmin(adminHash)) {
      return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
    }
    WeeklyWinner w = service.upsertWinner(weekStart, winnerEntryId, runnerUp1EntryId, runnerUp2EntryId);
    return ResponseEntity.ok(w);
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<Map<String, String>> badReq(IllegalArgumentException ex) {
    log.warn("400 Bad Request", ex);
    return ResponseEntity.badRequest().body(Map.of("error", Optional.ofNullable(ex.getMessage()).orElse("Bad request")));
  }

  @ExceptionHandler(IllegalStateException.class)
  public ResponseEntity<Map<String, String>> rateLimit(IllegalStateException ex) {
    log.warn("429 Too Many Requests", ex);
    return ResponseEntity.status(429).body(Map.of("error", Optional.ofNullable(ex.getMessage()).orElse("Too many requests")));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Map<String, String>> genericError(Exception ex) {
    log.error("500 Internal Error", ex);
    return ResponseEntity.status(500).body(Map.of("error", Optional.ofNullable(ex.getMessage()).orElse("Internal error")));
  }
}

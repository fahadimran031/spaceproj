package com.example.myproject.service;

import com.example.myproject.model.ContestEntry;
import com.example.myproject.model.EntryLike;
import com.example.myproject.model.WeeklyWinner;
import com.example.myproject.repository.ContestEntryRepository;
import com.example.myproject.repository.EntryLikeRepository;
import com.example.myproject.repository.WeeklyWinnerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ContestService {

  private static final Logger log = LoggerFactory.getLogger(ContestService.class);

  private final ContestEntryRepository entryRepo;
  private final EntryLikeRepository likeRepo;
  private final WeeklyWinnerRepository winnerRepo;

  public ContestService(ContestEntryRepository entryRepo,
                        EntryLikeRepository likeRepo,
                        WeeklyWinnerRepository winnerRepo) {
    this.entryRepo = entryRepo;
    this.likeRepo = likeRepo;
    this.winnerRepo = winnerRepo;
  }

  /* ---- entries ---- */

  @Transactional
  public ContestEntry createEntry(String userId, String category, String text, String imageUrl) {
    if ((text == null || text.isBlank()) && (imageUrl == null || imageUrl.isBlank())) {
      throw new IllegalArgumentException("Either text or imageUrl is required.");
    }

    Instant oneHourAgo = Instant.now().minus(1, ChronoUnit.HOURS);
    if (entryRepo.countByUserIdAndCreatedAtAfter(userId, oneHourAgo) >= 5) {
      throw new IllegalStateException("Rate limit exceeded (5 entries/hour).");
    }

    ContestEntry e = new ContestEntry();
    e.setUserId(userId);
    e.setCategory(category);
    // never persist nulls for these fields
    e.setText(text == null ? "" : text.trim());
    e.setImageUrl(imageUrl == null ? "" : imageUrl.trim());
    e.setReviewed(false);
    return entryRepo.save(e);
  }

  @Transactional(readOnly = true)
  public List<Map<String, Object>> listMyEntries(String userId, String category, String search, String sort) {
    List<ContestEntry> list = entryRepo.findByUserIdOrderByCreatedAtDesc(userId);

    if (category != null && !"All".equalsIgnoreCase(category)) {
      final String cat = category;
      list = list.stream()
          .filter(e -> cat.equalsIgnoreCase(e.getCategory()))
          .toList();
    }
    if (search != null && !search.isBlank()) {
      final String q = search.toLowerCase();
      list = list.stream()
          .filter(e ->
              (e.getText() == null ? "" : e.getText()).toLowerCase().contains(q) ||
              (e.getCategory() == null ? "" : e.getCategory()).toLowerCase().contains(q)
          )
          .toList();
    }

    Map<Long, Long> likeMap = likeCounts(list);

    // build response rows without Map.of (which rejects nulls)
    List<Map<String, Object>> out = new ArrayList<>(list.size());
    for (ContestEntry e : list) {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", e.getId());
      m.put("userId", e.getUserId() == null ? "" : e.getUserId());
      m.put("category", e.getCategory() == null ? "Uncategorized" : e.getCategory());
      m.put("text", e.getText() == null ? "" : e.getText());
      m.put("imageUrl", e.getImageUrl() == null ? "" : e.getImageUrl());
      m.put("reviewed", e.isReviewed()); // primitive boolean is safe
      m.put("likes", likeMap.getOrDefault(e.getId(), 0L));
      m.put("createdAt", e.getCreatedAt());
      out.add(m);
    }

    if ("top".equalsIgnoreCase(sort)) {
      out.sort((a, b) -> Long.compare((Long) b.get("likes"), (Long) a.get("likes")));
    }

    return out;
  }

  private Map<Long, Long> likeCounts(List<ContestEntry> entries) {
    if (entries.isEmpty()) return Collections.emptyMap();
    List<Long> ids = entries.stream().map(ContestEntry::getId).toList();
    Map<Long, Long> m = new HashMap<>();
    likeRepo.countByEntryIds(ids).forEach(p -> m.put(p.getEntryId(), p.getCnt()));
    return m;
  }

  @Transactional
  public long toggleLike(Long entryId, String userId) {
    Optional<EntryLike> existing = likeRepo.findByEntryIdAndUserId(entryId, userId);
    if (existing.isPresent()) {
      likeRepo.delete(existing.get());
    } else {
      EntryLike l = new EntryLike();
      l.setEntryId(entryId);
      l.setUserId(userId);
      likeRepo.save(l);
    }
    return likeRepo.countByEntryId(entryId);
  }

  /* ---- winners ---- */

  @Value("${app.admin.sha256}")
  private String adminHash;

  public boolean isAdmin(String providedHash) {
    return providedHash != null && providedHash.equalsIgnoreCase(adminHash);
  }

  @Transactional
  public WeeklyWinner upsertWinner(LocalDate weekStart, Long win, Long r1, Long r2) {
    return winnerRepo.findByWeekStart(weekStart)
        .map(w -> {
          w.setWinnerEntryId(win);
          w.setRunnerUp1EntryId(r1);
          w.setRunnerUp2EntryId(r2);
          return winnerRepo.save(w);
        })
        .orElseGet(() -> {
          WeeklyWinner w = new WeeklyWinner();
          w.setWeekStart(weekStart);
          w.setWinnerEntryId(win);
          w.setRunnerUp1EntryId(r1);
          w.setRunnerUp2EntryId(r2);
          return winnerRepo.save(w);
        });
  }

  @Transactional(readOnly = true)
  public List<WeeklyWinner> listWinners() {
    return winnerRepo.findAllByOrderByWeekStartDesc();
  }

  @Transactional(readOnly = true)
  public WeeklyWinner currentWinner() {
    LocalDate today = LocalDate.now(ZoneId.of("UTC"));
    LocalDate monday = today.with(java.time.DayOfWeek.MONDAY);
    return winnerRepo.findByWeekStart(monday).orElse(null);
  }
}

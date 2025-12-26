package com.example.myproject.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "contest_likes",
  uniqueConstraints = @UniqueConstraint(name="uq_like_entry_user", columnNames = {"entryId","userId"}),
  indexes = @Index(name="idx_like_entry", columnList = "entryId"))
public class EntryLike {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private Long entryId;

  @Column(nullable = false, length = 80)
  private String userId;

  @Column(nullable = false)
  private Instant createdAt = Instant.now();

  // getters/setters
  public Long getId() { return id; }
  public Long getEntryId() { return entryId; }
  public void setEntryId(Long entryId) { this.entryId = entryId; }
  public String getUserId() { return userId; }
  public void setUserId(String userId) { this.userId = userId; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

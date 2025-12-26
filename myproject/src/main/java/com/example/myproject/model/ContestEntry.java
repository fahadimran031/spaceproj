package com.example.myproject.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "contest_entries", indexes = {
  @Index(name = "idx_contest_user", columnList = "userId"),
  @Index(name = "idx_contest_created", columnList = "createdAt")
})
public class ContestEntry {

  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, length = 80)
  private String userId;

  @Column(nullable = false, length = 24)
  private String category;

  @Column(length = 400)
  private String text;

  @Column(length = 512)
  private String imageUrl;

  @Column(nullable = false)
  private boolean reviewed = false;

  @Column(nullable = false)
  private Instant createdAt;

  @Column(nullable = false)
  private Instant updatedAt;

  @PrePersist
  void onCreate() {
    this.createdAt = Instant.now();
    this.updatedAt = this.createdAt;
  }
  @PreUpdate
  void onUpdate() {
    this.updatedAt = Instant.now();
  }

  // getters/setters
  public Long getId() { return id; }
  public String getUserId() { return userId; }
  public void setUserId(String userId) { this.userId = userId; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getText() { return text; }
  public void setText(String text) { this.text = text; }
  public String getImageUrl() { return imageUrl; }
  public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
  public boolean isReviewed() { return reviewed; }
  public void setReviewed(boolean reviewed) { this.reviewed = reviewed; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}

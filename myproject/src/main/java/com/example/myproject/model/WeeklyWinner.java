package com.example.myproject.model;

import jakarta.persistence.*;
import java.time.*;

@Entity
@Table(name = "contest_weekly_winner",
       uniqueConstraints = @UniqueConstraint(name="uq_week_start", columnNames = "weekStart"))
public class WeeklyWinner {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private LocalDate weekStart;      // e.g. Monday of week

  @Column(nullable = false)
  private Long winnerEntryId;

  @Column
  private Long runnerUp1EntryId;

  @Column
  private Long runnerUp2EntryId;

  // getters/setters
  public Long getId() { return id; }
  public LocalDate getWeekStart() { return weekStart; }
  public void setWeekStart(LocalDate weekStart) { this.weekStart = weekStart; }
  public Long getWinnerEntryId() { return winnerEntryId; }
  public void setWinnerEntryId(Long winnerEntryId) { this.winnerEntryId = winnerEntryId; }
  public Long getRunnerUp1EntryId() { return runnerUp1EntryId; }
  public void setRunnerUp1EntryId(Long runnerUp1EntryId) { this.runnerUp1EntryId = runnerUp1EntryId; }
  public Long getRunnerUp2EntryId() { return runnerUp2EntryId; }
  public void setRunnerUp2EntryId(Long runnerUp2EntryId) { this.runnerUp2EntryId = runnerUp2EntryId; }
}

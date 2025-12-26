package com.example.myproject.repository;

import com.example.myproject.model.WeeklyWinner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.*;

public interface WeeklyWinnerRepository extends JpaRepository<WeeklyWinner, Long> {
  Optional<WeeklyWinner> findByWeekStart(LocalDate weekStart);
  List<WeeklyWinner> findAllByOrderByWeekStartDesc();
}

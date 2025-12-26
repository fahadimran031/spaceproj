package com.example.myproject.repository;

import com.example.myproject.model.ContestEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface ContestEntryRepository extends JpaRepository<ContestEntry, Long> {
  List<ContestEntry> findByUserIdOrderByCreatedAtDesc(String userId);
  long countByUserIdAndCreatedAtAfter(String userId, Instant after);
}

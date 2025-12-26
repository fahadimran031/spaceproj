package com.example.myproject.repository;

import com.example.myproject.model.EntryLike;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public interface EntryLikeRepository extends JpaRepository<EntryLike, Long> {
  Optional<EntryLike> findByEntryIdAndUserId(Long entryId, String userId);
  long countByEntryId(Long entryId);

  @Query("select l.entryId as entryId, count(l.id) as cnt from EntryLike l where l.entryId in :ids group by l.entryId")
  List<LikeCount> countByEntryIds(@Param("ids") Collection<Long> ids);

  interface LikeCount {
    Long getEntryId();
    Long getCnt();
  }
}

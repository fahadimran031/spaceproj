package com.example.myproject.repository;

import com.example.myproject.model.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ConversationRepository extends JpaRepository<Conversation, UUID> {
    // FIX: traverse relation with underscore (user.id), not userId
    List<Conversation> findAllByUser_IdOrderByUpdatedAtDesc(Long userId);
}

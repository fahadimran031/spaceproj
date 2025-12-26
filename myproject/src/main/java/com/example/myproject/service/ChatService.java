package com.example.myproject.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    // Google AI Studio API key
    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    private final RestTemplate restTemplate;

    // Google-style conversation history
    private final List<Map<String, Object>> history = new CopyOnWriteArrayList<>();
    private static final int MAX_TURNS = 40;

    public ChatService(RestTemplateBuilder restTemplateBuilder) {
        this.restTemplate = restTemplateBuilder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(30))
                .build();
    }

    public String getReply(String userPrompt) {

        // 🔒 Validate Google API key
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            log.error("Gemini API key missing (GEMINI_API_KEY)");
            return "Server configuration error: API key missing.";
        }

        if (!geminiApiKey.startsWith("AIza")) {
            log.error("Invalid Google API key format");
            return "Server configuration error: Invalid API key.";
        }

        // Add system instruction once
        if (history.isEmpty()) {
            history.add(Map.of(
                    "role", "user",
                    "parts", List.of(
                            Map.of(
                                    "text",
                                    "You are an assistant that ONLY answers questions about normal conversation, space, astronomy, planets, galaxies, and related topics. " +
                                    "If asked anything else, say: 'Sorry, I can only answer space-related questions.'"
                            )
                    )
            ));
        }

        // Add user message
        history.add(Map.of(
                "role", "user",
                "parts", List.of(
                        Map.of("text", userPrompt)
                )
        ));
        trimHistory();

        Map<String, Object> requestBody = Map.of(
                "contents", new ArrayList<>(history)
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity =
                new HttpEntity<>(requestBody, headers);

        String url =
                "https://generativelanguage.googleapis.com/v1beta/models/" +
                "gemini-3-flash-preview:generateContent?key=" + geminiApiKey;

        try {
            ResponseEntity<Map> response =
                    restTemplate.postForEntity(url, entity, Map.class);

            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                log.warn("Gemini non-2xx or empty body: {}", response.getStatusCode());
                return "No response from Gemini.";
            }

            String reply = extractText(response.getBody());
            if (reply != null && !reply.isBlank()) {
                history.add(Map.of(
                        "role", "model",
                        "parts", List.of(
                                Map.of("text", reply)
                        )
                ));
                trimHistory();
                return reply;
            }

            return "No response from Gemini.";
        } catch (Exception e) {
            log.error("Error talking to Gemini", e);
            return "Error talking to Gemini: " + e.getMessage();
        }
    }

    public String streamResponse(String userPrompt) {
        return getReply(userPrompt);
    }

    public void resetConversation() {
        history.clear();
    }

    private void trimHistory() {
        int maxEntries = MAX_TURNS * 2;
        if (history.size() > maxEntries) {
            history.subList(0, history.size() - maxEntries).clear();
        }
    }

    @SuppressWarnings("unchecked")
    private String extractText(Map<String, Object> body) {
        Object candidatesObj = body.get("candidates");
        if (!(candidatesObj instanceof List<?> candidates) || candidates.isEmpty()) return null;

        Object firstCandidate = candidates.get(0);
        if (!(firstCandidate instanceof Map<?, ?> candMap)) return null;

        Object contentObj = ((Map<String, Object>) candMap).get("content");
        if (!(contentObj instanceof Map<?, ?> content)) return null;

        Object partsObj = ((Map<String, Object>) content).get("parts");
        if (!(partsObj instanceof List<?> parts) || parts.isEmpty()) return null;

        Object firstPart = parts.get(0);
        if (!(firstPart instanceof Map<?, ?> partMap)) return null;

        Object textObj = ((Map<String, Object>) partMap).get("text");
        return textObj != null ? textObj.toString() : null;
    }
}

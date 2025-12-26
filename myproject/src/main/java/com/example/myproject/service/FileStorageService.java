package com.example.myproject.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.time.Instant;
import java.util.UUID;

@Service
public class FileStorageService {
  private final Path root;

  public FileStorageService(@Value("${app.upload.dir}") String uploadDir) throws IOException {
    this.root = Path.of(uploadDir).toAbsolutePath().normalize();
    Files.createDirectories(this.root);
  }

  public String save(MultipartFile file) throws IOException {
    String ext = ext(file.getOriginalFilename());
    String name = UUID.randomUUID() + "-" + Instant.now().toEpochMilli() + ext;
    Files.copy(file.getInputStream(), root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
    return "/uploads/" + name; // served by ResourceHandler below
  }

  private String ext(String fn) {
    if (fn == null) return ".bin";
    fn = fn.toLowerCase();
    if (fn.endsWith(".png")) return ".png";
    if (fn.endsWith(".jpg") || fn.endsWith(".jpeg")) return ".jpg";
    if (fn.endsWith(".webp")) return ".webp";
    if (fn.endsWith(".gif")) return ".gif";
    return ".bin";
  }
}

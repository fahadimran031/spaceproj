package com.example.myproject.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;

import java.nio.file.Path;

@Configuration
public class StaticResourceConfig implements WebMvcConfigurer {
  @Value("${app.upload.dir}")
  private String uploadDir;

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    Path p = Path.of(uploadDir).toAbsolutePath().normalize();
    registry.addResourceHandler("/uploads/**")
            .addResourceLocations("file:" + p + "/")
            .setCachePeriod(3600);
  }
}

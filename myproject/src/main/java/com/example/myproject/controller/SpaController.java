package com.example.myproject.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    /**
     * Forward all non-API, non-static requests to React index.html
     */
    @GetMapping({
            "/",
            "/login-signup",
            "/app",
            "/chat",
            "/contest",
            "/contest/**",
            "/solar-system",
            "/space-game"
    })
    public String forward() {
        return "forward:/index.html";
    }
}

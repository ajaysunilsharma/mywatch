package com.goatwatches.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Lightweight zero-cost geo hint endpoint powered by Cloudflare's CF-IPCountry
 * request header (no external IP-lookup API required).
 */
@RestController
@RequestMapping("/api/meta")
public class MetaController {

    @GetMapping("/geo")
    public ResponseEntity<Map<String, Object>> getGeo(HttpServletRequest request) {
        // Prefer X-Apex-Country forwarded by dev Vite proxy so Render US server hop doesn't overwrite visitor country
        String cfCountry = request.getHeader("X-Apex-Country");
        if (cfCountry == null || cfCountry.isBlank()) {
            cfCountry = request.getHeader("CF-IPCountry");
        }
        String code = cfCountry == null ? "" : cfCountry.trim().toUpperCase(Locale.ROOT);
        boolean detected = code.length() == 2 && !"XX".equals(code) && !"T1".equals(code);
        boolean isIndia = "IN".equals(code);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("country", detected ? code : "UNKNOWN");
        body.put("detected", detected);
        body.put("isIndia", isIndia);
        body.put("suggestedCurrency", isIndia ? "INR" : "USD");
        body.put("suggestedPreset", isIndia ? "india-favs" : "all");

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(body);
    }
}

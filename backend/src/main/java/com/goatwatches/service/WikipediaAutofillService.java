package com.goatwatches.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Lightweight factual lookup via en.wikipedia.org API (zero RapidAPI dependency,
 * zero copyrighted image scraping). Extracts a concise description and infers
 * style/movement/origin hints to help users add watches in seconds.
 */
@Slf4j
@Service
public class WikipediaAutofillService {

    private static final String UA = "ApexDial/1.0 (https://apexdial.com; apexdial1@gmail.com)";
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(6))
        .followRedirects(HttpClient.Redirect.NORMAL)
        .build();

    public WikipediaAutofillService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> lookup(String brand, String model) {
        Map<String, Object> result = new LinkedHashMap<>();
        String cleanBrand = brand == null ? "" : brand.trim();
        String cleanModel = model == null ? "" : model.trim();
        if (cleanBrand.isBlank() && cleanModel.isBlank()) {
            result.put("found", false);
            return result;
        }

        String query = (cleanBrand + " " + cleanModel + " watch").trim();
        String inferredCountry = inferCountry(cleanBrand);
        if (inferredCountry != null) result.put("originCountry", inferredCountry);

        try {
            String encoded = URLEncoder.encode(query, StandardCharsets.UTF_8);
            URI searchUri = URI.create(
                "https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=3&format=json&srsearch=" + encoded
            );
            HttpRequest searchReq = HttpRequest.newBuilder(searchUri)
                .timeout(Duration.ofSeconds(6))
                .header("User-Agent", UA)
                .GET()
                .build();

            HttpResponse<String> searchRes = httpClient.send(searchReq, HttpResponse.BodyHandlers.ofString());
            if (searchRes.statusCode() != 200) {
                result.put("found", false);
                return result;
            }

            JsonNode hits = objectMapper.readTree(searchRes.body()).path("query").path("search");
            if (!hits.isArray() || hits.isEmpty()) {
                result.put("found", false);
                return result;
            }

            String title = hits.get(0).path("title").asText("");
            if (title.isBlank()) {
                result.put("found", false);
                return result;
            }

            String titleEncoded = URLEncoder.encode(title.replace(' ', '_'), StandardCharsets.UTF_8);
            URI summaryUri = URI.create("https://en.wikipedia.org/api/rest_v1/page/summary/" + titleEncoded);
            HttpRequest sumReq = HttpRequest.newBuilder(summaryUri)
                .timeout(Duration.ofSeconds(6))
                .header("User-Agent", UA)
                .GET()
                .build();

            HttpResponse<String> sumRes = httpClient.send(sumReq, HttpResponse.BodyHandlers.ofString());
            if (sumRes.statusCode() != 200) {
                result.put("found", false);
                return result;
            }

            JsonNode sum = objectMapper.readTree(sumRes.body());
            String extract = sum.path("extract").asText("").trim();
            if (extract.isBlank()) {
                result.put("found", false);
                return result;
            }

            String shortDesc = trimToTwoSentences(extract, 380);
            String combined = (cleanBrand + " " + cleanModel + " " + shortDesc).toLowerCase();

            result.put("found", true);
            result.put("sourceTitle", title);
            result.put("description", shortDesc);

            String style = inferStyle(combined);
            if (style != null) result.put("style", style);

            String movement = inferMovement(combined);
            if (movement != null) result.put("movement", movement);

            if (inferredCountry == null) {
                String countryFromText = inferCountry(combined);
                if (countryFromText != null) result.put("originCountry", countryFromText);
            }

            return result;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            result.put("found", false);
            return result;
        } catch (Exception e) {
            log.debug("Wikipedia autofill skipped for {} {}: {}", cleanBrand, cleanModel, e.getMessage());
            result.put("found", false);
            return result;
        }
    }

    private String trimToTwoSentences(String text, int maxLen) {
        String normalized = text.replaceAll("\\s+", " ").trim();
        String[] parts = normalized.split("(?<=\\.)\\s+");
        String candidate = parts.length >= 2 ? parts[0] + " " + parts[1] : normalized;
        if (candidate.length() > maxLen) {
            return candidate.substring(0, maxLen - 1).trim() + "…";
        }
        return candidate;
    }

    private String inferStyle(String s) {
        if (s.contains("diver") || s.contains("diving") || s.contains("scuba") || s.contains("water-resistant")) return "Diver";
        if (s.contains("chronograph") || s.contains("tachymeter") || s.contains("stopwatch")) return "Chronograph";
        if (s.contains("gmt") || s.contains("dual time") || s.contains("time zone")) return "GMT";
        if (s.contains("pilot") || s.contains("aviation") || s.contains("flieger")) return "Pilot";
        if (s.contains("field watch") || s.contains("military")) return "Field";
        if (s.contains("digital") || s.contains("lcd") || s.contains("g-shock")) return "Digital";
        if (s.contains("dress watch") || s.contains("formal")) return "Dress";
        if (s.contains("integrated bracelet")) return "Integrated";
        return "Everyday";
    }

    private String inferMovement(String s) {
        if (s.contains("spring drive")) return "Spring Drive";
        if (s.contains("eco-drive") || s.contains("solar")) return "Solar";
        if (s.contains("digital")) return "Digital Quartz";
        if (s.contains("manual") || s.contains("hand-wound") || s.contains("hand wound")) return "Manual";
        if (s.contains("quartz") || s.contains("battery")) return "Quartz";
        if (s.contains("automatic") || s.contains("self-winding") || s.contains("mechanical")) return "Automatic";
        return null;
    }

    private String inferCountry(String s) {
        String l = s.toLowerCase();
        if (l.matches(".*\\b(rolex|omega|tudor|patek|audemars|vacheron|jaeger|cartier|longines|tissot|breitling|iwc|oris|blancpain|zenith|tag heuer|chopard|breguet|girard|swiss|switzerland)\\b.*")) return "Switzerland";
        if (l.matches(".*\\b(seiko|grand seiko|casio|g-shock|citizen|orient|japan|japanese)\\b.*")) return "Japan";
        if (l.matches(".*\\b(sinn|nomos|junghans|stowa|laco|lange|glashütte|glashutte|germany|german)\\b.*")) return "Germany";
        if (l.matches(".*\\b(timex|bulova|marathon|hamilton|usa|american)\\b.*")) return "USA";
        if (l.matches(".*\\b(panerai|bulgari|bvlgari|italy|italian)\\b.*")) return "Italy";
        return null;
    }
}

package com.goatwatches.controller;

import com.goatwatches.entity.Review;
import com.goatwatches.entity.Watch;
import com.goatwatches.service.WatchService;
import com.goatwatches.service.WikipediaAutofillService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/watches")
public class WatchController {

    private static final Logger log = LoggerFactory.getLogger(WatchController.class);

    @Autowired
    private WatchService watchService;

    @Autowired
    private WikipediaAutofillService wikipediaAutofillService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getWatches(
            @RequestParam(defaultValue = "top") String sort,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) String style,
            @RequestParam(required = false) String movement,
            @RequestParam(required = false) String country,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {

        Page<Watch> watchPage = watchService.getWatches(
            sort, brand, style, movement, country, minPrice, maxPrice, q, page, size
        );

        Map<String, Object> response = new HashMap<>();
        response.put("watches", watchPage.getContent());
        response.put("currentPage", watchPage.getNumber());
        response.put("totalPages", watchPage.getTotalPages());
        response.put("totalItems", watchPage.getTotalElements());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/facets")
    public ResponseEntity<Map<String, Object>> getFacets() {
        return ResponseEntity.ok(watchService.getFacets());
    }

    @GetMapping("/check-duplicate")
    public ResponseEntity<Map<String, Object>> checkDuplicate(
            @RequestParam String brand,
            @RequestParam String model) {
        return watchService.findDuplicate(brand, model)
            .map(w -> ResponseEntity.ok(Map.<String, Object>of(
                "exists", true,
                "watch", Map.of(
                    "id", w.getId(),
                    "brand", w.getBrand(),
                    "model", w.getModel(),
                    "upvotes", w.getUpvotes() == null ? 0 : w.getUpvotes()
                )
            )))
            .orElse(ResponseEntity.ok(Map.of("exists", false)));
    }

    @GetMapping("/autofill")
    public ResponseEntity<Map<String, Object>> autofill(
            @RequestParam(defaultValue = "") String brand,
            @RequestParam(defaultValue = "") String model) {
        return ResponseEntity.ok(wikipediaAutofillService.lookup(brand, model));
    }

    @GetMapping("/my-votes")
    public ResponseEntity<Map<String, Integer>> getMyVotes(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(watchService.getUserVotes(principal.getName()));
    }

    @GetMapping("/search")
    public ResponseEntity<List<Watch>> searchWatches(@RequestParam String query) {
        if (query == null || query.trim().length() < 2) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(watchService.searchWatches(query.trim()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getWatch(@PathVariable String id) {
        return watchService.getWatch(id)
            .map(watch -> {
                Map<String, Object> response = new HashMap<>();
                response.put("watch", watch);
                response.put("reviewCount", watchService.getReviewCount(id));
                return ResponseEntity.ok(response);
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createWatch(
            @RequestParam String brand,
            @RequestParam String model,
            @RequestParam(required = false) String style,
            @RequestParam(required = false) String movement,
            @RequestParam(required = false) String originCountry,
            @RequestParam(required = false) Double priceUsd,
            @RequestParam(required = false) String referenceNumber,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String youtubeUrl,
            @RequestParam(required = false) String createdBy,
            @RequestParam(required = false) String imageAuthor,
            @RequestParam(required = false) String imageLicense,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Please sign in to add a watch"));
        }

        boolean isAdmin = authentication.getAuthorities().stream()
            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        String submitter = authentication.getName();

        try {
            Watch savedWatch = watchService.createWatch(
                brand, model, style, movement, originCountry, priceUsd,
                referenceNumber, year, description, youtubeUrl, submitter,
                imageAuthor, imageLicense, isAdmin, image
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(savedWatch);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Failed to add watch"));
        }
    }

    @PostMapping(value = "/{id}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadWatchPhoto(
            @PathVariable String id,
            @RequestParam("image") MultipartFile image,
            Principal principal,
            Authentication authentication) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Please sign in to upload a wristshot"));
        }
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        try {
            Watch updated = watchService.uploadWatchPhoto(id, image, authentication, isAdmin);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Failed to upload photo for watch {}: {}", id, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Failed to upload wristshot"));
        }
    }

    @PostMapping("/{id}/verify")
    public ResponseEntity<Watch> verifyWatch(@PathVariable String id) {
        return watchService.verifyWatch(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/reviews")
    public ResponseEntity<Map<String, Object>> getReviews(
            @PathVariable String id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<Review> reviewPage = watchService.getReviews(id, page, size);
        Map<String, Object> response = new HashMap<>();
        response.put("reviews", reviewPage.getContent());
        response.put("currentPage", reviewPage.getNumber());
        response.put("totalPages", reviewPage.getTotalPages());
        response.put("totalItems", reviewPage.getTotalElements());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/reviews")
    public ResponseEntity<?> createReview(
            @PathVariable String id,
            @RequestParam String content,
            @RequestParam(required = false) MultipartFile image) {

        try {
            Review savedReview = watchService.createReview(id, content, image);
            return ResponseEntity.status(HttpStatus.CREATED).body(savedReview);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Failed to create review for watch {}: {}", id, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Failed to create review"));
        }
    }

    @PostMapping("/{id}/vote")
    public ResponseEntity<?> vote(
            @PathVariable String id,
            @RequestBody Map<String, Object> voteRequest,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Please sign in to vote"));
        }

        try {
            Object rawVote = voteRequest.get("vote");
            int vote = rawVote instanceof Number n ? n.intValue() : 0;

            if (vote != 1 && vote != -1) {
                return ResponseEntity.badRequest().body(Map.of("error", "Vote must be 1 or -1"));
            }

            Map<String, Object> result = watchService.vote(id, principal.getName(), vote);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Failed to vote"));
        }
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Watch> updateWatch(
            @PathVariable String id,
            @RequestParam("brand") String brand,
            @RequestParam("model") String model,
            @RequestParam(value = "style", required = false) String style,
            @RequestParam(value = "movement", required = false) String movement,
            @RequestParam(value = "originCountry", required = false) String originCountry,
            @RequestParam(value = "referenceNumber", required = false) String referenceNumber,
            @RequestParam(value = "year", required = false) Integer year,
            @RequestParam(value = "priceUsd", required = false) Double priceUsd,
            @RequestParam("description") String description,
            @RequestParam(value = "youtubeUrl", required = false) String youtubeUrl,
            @RequestParam(value = "image", required = false) MultipartFile image) {

        return watchService.updateWatch(
                id, brand, model, style, movement, originCountry,
                referenceNumber, year, priceUsd, description, youtubeUrl, image
            )
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteWatch(@PathVariable String id) {
        try {
            watchService.deleteWatch(id);
            return ResponseEntity.ok(Map.of("message", "Watch deleted successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}

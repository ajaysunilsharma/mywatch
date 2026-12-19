package com.goatwatches.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Entity
@Table(name = "watches")
public class Watch {
    @Id
    private String id;

    @Column(nullable = false)
    private String brand;

    @Column(name = "reference_number", unique = true)
    private String referenceNumber;

    @Column(nullable = false)
    private String model;

    @Column(name = "style")
    private String style;

    @Column(name = "movement")
    private String movement;

    @Column(name = "origin_country")
    private String originCountry;

    @Column(name = "watch_year")
    private Integer year;

    @Column(length = 2000)
    private String description;

    @Column(name = "youtube_url", length = 500)
    private String youtubeUrl;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "thumbnail_url", length = 1000)
    private String thumbnailUrl;

    @Column(name = "image_author")
    private String imageAuthor;

    @Column(name = "image_author_url", length = 1000)
    private String imageAuthorUrl;

    @Column(name = "image_source_url", length = 1000)
    private String imageSourceUrl;

    @Column(name = "image_license")
    private String imageLicense;

    @Column(name = "image_license_url", length = 500)
    private String imageLicenseUrl;

    @Column(name = "net_votes")
    private Integer netVotes = 0;

    @Column(name = "upvotes")
    private Integer upvotes = 0;

    @Column(name = "downvotes")
    private Integer downvotes = 0;

    @Column(name = "ranking_score")
    private Double rankingScore = 0.0;

    @Column(name = "system_rank")
    private Integer systemRank = 0;

    // Numeric USD price for range filtering (e.g. "under $1000")
    @Column(name = "price_usd")
    private Double priceUsd;

    @Column(name = "review_count")
    private Integer reviewCount = 0;

    // Seeded and admin-created/approved watches are verified; community submissions start false
    @Column(name = "verified")
    private Boolean verified = true;

    @PrePersist
    protected void onCreate() {
        if (id == null) {
            id = UUID.randomUUID().toString();
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}

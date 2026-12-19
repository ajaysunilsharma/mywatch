package com.goatwatches.repository;

import com.goatwatches.entity.Watch;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface WatchRepository extends JpaRepository<Watch, String>, JpaSpecificationExecutor<Watch> {
    boolean existsByReferenceNumber(String referenceNumber);
    boolean existsByBrandIgnoreCaseAndModelIgnoreCase(String brand, String model);
    Optional<Watch> findFirstByBrandIgnoreCaseAndModelIgnoreCase(String brand, String model);
    long countByCreatedByAndCreatedAtAfter(String createdBy, LocalDateTime after);

    @Query("SELECT DISTINCT w.brand FROM Watch w WHERE w.brand IS NOT NULL ORDER BY w.brand ASC")
    List<String> findDistinctBrands();

    @Query("SELECT DISTINCT w.style FROM Watch w WHERE w.style IS NOT NULL ORDER BY w.style ASC")
    List<String> findDistinctStyles();

    @Query("SELECT DISTINCT w.movement FROM Watch w WHERE w.movement IS NOT NULL ORDER BY w.movement ASC")
    List<String> findDistinctMovements();

    @Query("SELECT DISTINCT w.originCountry FROM Watch w WHERE w.originCountry IS NOT NULL ORDER BY w.originCountry ASC")
    List<String> findDistinctCountries();

    @Query("SELECT MIN(w.priceUsd) FROM Watch w WHERE w.priceUsd IS NOT NULL")
    Double findMinPrice();

    @Query("SELECT MAX(w.priceUsd) FROM Watch w WHERE w.priceUsd IS NOT NULL")
    Double findMaxPrice();

    @Query("SELECT w FROM Watch w WHERE LOWER(w.brand) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(w.model) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(COALESCE(w.style, '')) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<Watch> searchWatches(@Param("query") String query);

    Page<Watch> findAllByOrderByReviewCountDescNetVotesDesc(Pageable pageable);
}

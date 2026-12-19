package com.goatwatches.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.goatwatches.entity.Watch;
import com.goatwatches.repository.WatchRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;

@Slf4j
@Component
public class WatchSeeder implements CommandLineRunner {

    private final WatchRepository watchRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.seeder.enabled:true}")
    private boolean seederEnabled;

    public WatchSeeder(WatchRepository watchRepository, ObjectMapper objectMapper) {
        this.watchRepository = watchRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) {
        if (!seederEnabled) {
            log.info("Watch seeding disabled via app.seeder.enabled=false");
            return;
        }
        seedFromJson();
    }

    private void seedFromJson() {
        try {
            ClassPathResource resource = new ClassPathResource("seed/watches.json");
            if (!resource.exists()) {
                log.warn("Seed file seed/watches.json not found; skipping");
                return;
            }
            try (InputStream in = resource.getInputStream()) {
                List<Watch> seeds = objectMapper.readValue(in, new TypeReference<>() {});
                int inserted = 0;
                for (Watch seed : seeds) {
                    boolean exists = (seed.getReferenceNumber() != null && watchRepository.existsByReferenceNumber(seed.getReferenceNumber()))
                        || watchRepository.existsByBrandIgnoreCaseAndModelIgnoreCase(seed.getBrand(), seed.getModel());
                    if (!exists) {
                        seed.setId(null);
                        if (seed.getCreatedBy() == null) seed.setCreatedBy("ApexDial Curator");
                        if (seed.getNetVotes() == null) seed.setNetVotes(0);
                        if (seed.getUpvotes() == null) seed.setUpvotes(0);
                        if (seed.getDownvotes() == null) seed.setDownvotes(0);
                        if (seed.getRankingScore() == null) seed.setRankingScore(0.0);
                        if (seed.getSystemRank() == null) seed.setSystemRank(0);
                        if (seed.getReviewCount() == null) seed.setReviewCount(0);
                        seed.setVerified(true);
                        watchRepository.save(seed);
                        inserted++;
                    }
                }
                log.info("Seeded {} new curated watches ({} total in catalog).", inserted, seeds.size());
            }
        } catch (Exception e) {
            log.error("Failed to seed watches from seed/watches.json: {}", e.getMessage(), e);
        }
    }
}

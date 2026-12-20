package com.goatwatches.service;

import com.goatwatches.entity.Review;
import com.goatwatches.entity.Vote;
import com.goatwatches.entity.Watch;
import com.goatwatches.repository.ReviewRepository;
import com.goatwatches.repository.VoteRepository;
import com.goatwatches.repository.WatchRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class WatchService {

    @Autowired
    private WatchRepository watchRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private VoteRepository voteRepository;

    @Autowired
    private FileStorageService fileStorageService;

    @Autowired
    private AuthService authService;

    public Page<Watch> getWatches(
            String sortKey,
            String brand,
            String style,
            String movement,
            String country,
            Double minPrice,
            Double maxPrice,
            String query,
            int page,
            int size) {

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Sort sort = switch (sortKey != null ? sortKey.toLowerCase() : "top") {
            case "reviews" -> Sort.by(Sort.Order.desc("reviewCount"), Sort.Order.desc("rankingScore"), Sort.Order.desc("netVotes"));
            case "price_asc" -> Sort.by(Sort.Order.asc("priceUsd").nullsLast(), Sort.Order.desc("rankingScore"));
            case "price_desc" -> Sort.by(Sort.Order.desc("priceUsd").nullsLast(), Sort.Order.desc("rankingScore"));
            case "newest" -> Sort.by(Sort.Order.desc("createdAt"));
            case "popular" -> Sort.by(Sort.Order.desc("upvotes"), Sort.Order.desc("rankingScore"));
            default -> Sort.by(
                Sort.Order.desc("rankingScore"),
                Sort.Order.desc("netVotes"),
                Sort.Order.asc("systemRank"),
                Sort.Order.asc("brand")
            );
        };

        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        Specification<Watch> spec = (root, criteriaQuery, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (brand != null && !brand.isBlank()) {
                List<String> brands = Arrays.stream(brand.split(","))
                    .map(s -> s.trim().toLowerCase())
                    .filter(s -> !s.isEmpty())
                    .toList();
                if (!brands.isEmpty()) {
                    predicates.add(cb.lower(root.get("brand")).in(brands));
                }
            }

            if (style != null && !style.isBlank()) {
                List<String> styles = Arrays.stream(style.split(","))
                    .map(s -> s.trim().toLowerCase())
                    .filter(s -> !s.isEmpty())
                    .toList();
                if (!styles.isEmpty()) {
                    predicates.add(cb.lower(root.get("style")).in(styles));
                }
            }

            if (movement != null && !movement.isBlank()) {
                List<String> movements = Arrays.stream(movement.split(","))
                    .map(s -> s.trim().toLowerCase())
                    .filter(s -> !s.isEmpty())
                    .toList();
                if (!movements.isEmpty()) {
                    predicates.add(cb.lower(root.get("movement")).in(movements));
                }
            }

            if (country != null && !country.isBlank()) {
                List<String> countries = Arrays.stream(country.split(","))
                    .map(s -> s.trim().toLowerCase())
                    .filter(s -> !s.isEmpty())
                    .toList();
                if (!countries.isEmpty()) {
                    predicates.add(cb.lower(root.get("originCountry")).in(countries));
                }
            }

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("priceUsd"), minPrice));
            }

            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("priceUsd"), maxPrice));
            }

            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                Predicate byBrand = cb.like(cb.lower(root.get("brand")), pattern);
                Predicate byModel = cb.like(cb.lower(root.get("model")), pattern);
                Predicate byStyle = cb.like(cb.lower(cb.coalesce(root.get("style"), "")), pattern);
                Predicate byDesc = cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern);
                Predicate byCountry = cb.like(cb.lower(cb.coalesce(root.get("originCountry"), "")), pattern);
                predicates.add(cb.or(byBrand, byModel, byStyle, byDesc, byCountry));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return watchRepository.findAll(spec, pageable);
    }

    public Map<String, Object> getFacets() {
        Map<String, Object> facets = new LinkedHashMap<>();
        facets.put("brands", watchRepository.findDistinctBrands());
        facets.put("styles", watchRepository.findDistinctStyles());
        facets.put("movements", watchRepository.findDistinctMovements());
        facets.put("countries", watchRepository.findDistinctCountries());
        facets.put("minPrice", watchRepository.findMinPrice());
        facets.put("maxPrice", watchRepository.findMaxPrice());
        facets.put("totalWatches", watchRepository.count());
        return facets;
    }

    public Map<String, Integer> getUserVotes(String voterToken) {
        if (voterToken == null || voterToken.isBlank()) return Map.of();
        Map<String, Integer> votes = new HashMap<>();
        for (Vote v : voteRepository.findByVoterToken(voterToken)) {
            votes.put(v.getWatchId(), v.getVoteValue());
        }
        return votes;
    }

    public Optional<Watch> getWatch(String id) {
        return watchRepository.findById(id);
    }

    public Optional<Watch> findDuplicate(String brand, String model) {
        if (brand == null || brand.isBlank() || model == null || model.isBlank()) {
            return Optional.empty();
        }
        return watchRepository.findFirstByBrandIgnoreCaseAndModelIgnoreCase(brand.trim(), model.trim());
    }

    public Watch createWatch(Watch watch) {
        if (watchRepository.existsByBrandIgnoreCaseAndModelIgnoreCase(
                watch.getBrand(), watch.getModel())) {
            throw new IllegalArgumentException("Watch already exists on ApexDial");
        }
        return watchRepository.save(watch);
    }

    @Transactional
    public Watch createWatch(
            String brand,
            String model,
            String style,
            String movement,
            String originCountry,
            Double priceUsd,
            String referenceNumber,
            Integer year,
            String description,
            String youtubeUrl,
            String createdBy,
            String imageAuthor,
            String imageLicense,
            boolean isAdmin,
            MultipartFile image) throws IOException {

        String cleanBrand = brand == null ? "" : brand.trim();
        String cleanModel = model == null ? "" : model.trim();
        if (cleanBrand.length() < 2 || cleanModel.length() < 1) {
            throw new IllegalArgumentException("Please enter both brand and model name");
        }

        if (watchRepository.existsByBrandIgnoreCaseAndModelIgnoreCase(cleanBrand, cleanModel)) {
            throw new IllegalArgumentException("Watch already exists on ApexDial");
        }

        String submitter = (createdBy != null && !createdBy.isBlank()) ? createdBy.trim() : "Community";
        if (!isAdmin && !"Community".equals(submitter)) {
            long recentCount = watchRepository.countByCreatedByAndCreatedAtAfter(
                submitter, LocalDateTime.now().minusHours(1)
            );
            if (recentCount >= 5) {
                throw new SecurityException("You can add up to 5 watches per hour. Please try again shortly.");
            }
        }

        Watch watch = new Watch();
        watch.setBrand(cleanBrand);
        watch.setModel(cleanModel);
        watch.setStyle((style != null && !style.isBlank()) ? style.trim() : "Everyday");
        watch.setMovement((movement != null && !movement.isBlank()) ? movement.trim() : null);
        watch.setOriginCountry((originCountry != null && !originCountry.isBlank()) ? originCountry.trim() : null);
        watch.setPriceUsd(priceUsd);
        if (referenceNumber != null && !referenceNumber.isBlank()) {
            watch.setReferenceNumber(referenceNumber.trim());
        }
        watch.setYear(year);
        String cleanDesc = (description != null && !description.isBlank())
            ? description.trim()
            : ("Added by the ApexDial community — share your thoughts, specs, or wristshot of the " + cleanBrand + " " + cleanModel + ".");
        watch.setDescription(cleanDesc);
        watch.setYoutubeUrl((youtubeUrl != null && !youtubeUrl.isBlank()) ? youtubeUrl.trim() : null);
        watch.setImageAuthor(imageAuthor);
        watch.setImageLicense(imageLicense != null && !imageLicense.isBlank() ? imageLicense : "Community Upload");
        watch.setCreatedBy(submitter);
        watch.setVerified(isAdmin);

        if (image != null && !image.isEmpty()) {
            String imageUrl = fileStorageService.storeFile(image);
            watch.setThumbnailUrl(imageUrl);
        }

        Watch saved = watchRepository.save(watch);

        // Automatically cast the submitter's initial +1 upvote so new entries enter the ranking immediately
        if (!"Community".equals(submitter)) {
            Vote initialVote = new Vote();
            initialVote.setWatchId(saved.getId());
            initialVote.setVoterToken(submitter);
            initialVote.setVoteValue(1);
            voteRepository.save(initialVote);
            saved.setUpvotes(1);
            saved.setDownvotes(0);
            saved.setNetVotes(1);
            saved.setRankingScore(calculateWilsonScore(1, 0));
            saved = watchRepository.save(saved);
        }

        return saved;
    }

    @Transactional
    public Watch uploadWatchPhoto(String id, MultipartFile image, Authentication authentication, boolean isAdmin) throws IOException {
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Please select a watch photo to upload");
        }
        Watch watch = watchRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Watch not found"));

        var currentUser = authService.getCurrentUser(authentication);
        String username = currentUser != null && currentUser.getUsername() != null ? currentUser.getUsername() : "community";
        boolean hasNoPhoto = watch.getThumbnailUrl() == null || watch.getThumbnailUrl().isBlank();
        boolean isOwner = username.equalsIgnoreCase(watch.getCreatedBy());
        boolean isWikimedia = watch.getImageSourceUrl() != null && watch.getImageSourceUrl().toLowerCase().contains("wikimedia.org");
        if (!hasNoPhoto && !isWikimedia && !isOwner && !isAdmin) {
            throw new SecurityException("This watch already has a community photo. Post a review with your wristshot instead!");
        }

        String imageUrl = fileStorageService.storeFile(image);
        watch.setThumbnailUrl(imageUrl);
        watch.setImageAuthor(username);
        watch.setImageAuthorUrl(null);
        watch.setImageSourceUrl(null);
        watch.setImageLicense("Community Wristshot");
        watch.setImageLicenseUrl(null);
        return watchRepository.save(watch);
    }

    @Transactional
    public Optional<Watch> verifyWatch(String id) {
        return watchRepository.findById(id).map(watch -> {
            watch.setVerified(true);
            return watchRepository.save(watch);
        });
    }

    @Transactional
    public void deleteWatch(String id) {
        Watch watch = watchRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Watch not found"));

        if (watch.getThumbnailUrl() != null) {
            fileStorageService.deleteFile(watch.getThumbnailUrl());
        }

        Page<Review> reviews = reviewRepository.findByWatchIdOrderByCreatedAtDesc(
            id, PageRequest.of(0, 1000));
        for (Review review : reviews) {
            if (review.getImageUrl() != null) {
                fileStorageService.deleteFile(review.getImageUrl());
            }
        }

        reviewRepository.deleteAll(reviews);
        voteRepository.deleteAll(voteRepository.findByWatchId(id));
        watchRepository.delete(watch);
    }

    public Page<Review> getReviews(String watchId, int page, int size) {
        return reviewRepository.findByWatchIdOrderByCreatedAtDesc(
            watchId, PageRequest.of(page, size));
    }

    @Transactional
    public Review createReview(Review review) {
        Watch watch = watchRepository.findById(review.getWatchId())
            .orElseThrow(() -> new IllegalArgumentException("Watch not found"));

        Review savedReview = reviewRepository.save(review);
        watch.setReviewCount((watch.getReviewCount() == null ? 0 : watch.getReviewCount()) + 1);

        // Promote a community wristshot to the watch's primary leaderboard image
        // if it currently uses the default burgundy illustration or a Wikimedia Commons seed photo.
        if (savedReview.getImageUrl() != null && !savedReview.getImageUrl().isBlank() && shouldPromoteWristshot(watch)) {
            watch.setThumbnailUrl(savedReview.getImageUrl());
            watch.setImageAuthor(savedReview.getAuthorName());
            watch.setImageAuthorUrl(null);
            watch.setImageSourceUrl(null);
            watch.setImageLicense("Community Wristshot");
            watch.setImageLicenseUrl(null);
        }

        watchRepository.save(watch);
        return savedReview;
    }

    private boolean shouldPromoteWristshot(Watch watch) {
        String thumb = watch.getThumbnailUrl();
        if (thumb == null || thumb.isBlank()) {
            return true;
        }
        String sourceUrl = watch.getImageSourceUrl();
        return sourceUrl != null && sourceUrl.toLowerCase().contains("wikimedia.org");
    }

    @Transactional
    public Review createReview(String id, String content, MultipartFile image) throws IOException {
        if (content == null || content.isBlank() || content.length() > 1000) {
            throw new IllegalArgumentException("Review must be between 1 and 1000 characters");
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        var response = authService.getCurrentUser(authentication);

        Review review = new Review();
        review.setWatchId(id);
        review.setAuthorName(response.getUsername());
        review.setContent(content.trim());

        if (image != null && !image.isEmpty()) {
            String imageUrl = fileStorageService.storeFile(image);
            review.setImageUrl(imageUrl);
        }

        return createReview(review);
    }

    @Transactional
    public void deleteReview(String id) {
        Review review = reviewRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Review not found"));

        if (review.getImageUrl() != null) {
            fileStorageService.deleteFile(review.getImageUrl());
        }

        watchRepository.findById(review.getWatchId()).ifPresent(watch -> {
            int current = watch.getReviewCount() == null ? 0 : watch.getReviewCount();
            watch.setReviewCount(Math.max(0, current - 1));
            if (review.getImageUrl() != null && review.getImageUrl().equals(watch.getThumbnailUrl())) {
                watch.setThumbnailUrl(null);
                watch.setImageAuthor(null);
                watch.setImageAuthorUrl(null);
                watch.setImageSourceUrl(null);
                watch.setImageLicense(null);
                watch.setImageLicenseUrl(null);
            }
            watchRepository.save(watch);
        });

        reviewRepository.delete(review);
    }

    public long getReviewCount(String watchId) {
        return reviewRepository.countByWatchId(watchId);
    }

    @Transactional
    public Map<String, Object> vote(String watchId, String voterToken, int voteValue) {
        Watch watch = watchRepository.findById(watchId)
            .orElseThrow(() -> new IllegalArgumentException("Watch not found"));

        if (watch.getUpvotes() == null) watch.setUpvotes(0);
        if (watch.getDownvotes() == null) watch.setDownvotes(0);
        if (watch.getNetVotes() == null) watch.setNetVotes(0);

        Optional<Vote> existingVote = voteRepository.findByWatchIdAndVoterToken(watchId, voterToken);
        int userVote;

        if (existingVote.isPresent()) {
            Vote vote = existingVote.get();
            int oldValue = vote.getVoteValue();

            if (oldValue == voteValue) {
                // Toggle off repeated click
                voteRepository.delete(vote);
                if (oldValue == 1) watch.setUpvotes(Math.max(0, watch.getUpvotes() - 1));
                else watch.setDownvotes(Math.max(0, watch.getDownvotes() - 1));
                watch.setNetVotes(watch.getUpvotes() - watch.getDownvotes());
                userVote = 0;
            } else {
                vote.setVoteValue(voteValue);
                voteRepository.save(vote);
                if (oldValue == 1) watch.setUpvotes(Math.max(0, watch.getUpvotes() - 1));
                else watch.setDownvotes(Math.max(0, watch.getDownvotes() - 1));
                if (voteValue == 1) watch.setUpvotes(watch.getUpvotes() + 1);
                else watch.setDownvotes(watch.getDownvotes() + 1);
                watch.setNetVotes(watch.getUpvotes() - watch.getDownvotes());
                userVote = voteValue;
            }
        } else {
            Vote vote = new Vote();
            vote.setWatchId(watchId);
            vote.setVoterToken(voterToken);
            vote.setVoteValue(voteValue);
            voteRepository.save(vote);

            if (voteValue == 1) watch.setUpvotes(watch.getUpvotes() + 1);
            else watch.setDownvotes(watch.getDownvotes() + 1);
            watch.setNetVotes(watch.getUpvotes() - watch.getDownvotes());
            userVote = voteValue;
        }

        watch.setRankingScore(calculateWilsonScore(watch.getUpvotes(), watch.getDownvotes()));
        Watch saved = watchRepository.save(watch);

        Map<String, Object> result = new HashMap<>();
        result.put("watch", saved);
        result.put("userVote", userVote);
        return result;
    }

    private double calculateWilsonScore(int upvotes, int downvotes) {
        int n = upvotes + downvotes;
        if (n == 0) return 0.0;
        double z = 1.96;
        double phat = (double) upvotes / n;
        return (phat + z * z / (2 * n) - z * Math.sqrt((phat * (1 - phat) + z * z / (4 * n)) / n))
            / (1 + z * z / n);
    }

    public Optional<Watch> updateWatch(
            String id,
            String brand,
            String model,
            String style,
            String movement,
            String originCountry,
            String referenceNumber,
            Integer year,
            Double priceUsd,
            String description,
            String youtubeUrl,
            MultipartFile image) {
        return watchRepository.findById(id).map(watch -> {
            watch.setBrand(brand);
            watch.setModel(model);
            if (style != null) watch.setStyle(style);
            if (movement != null) watch.setMovement(movement);
            if (originCountry != null) watch.setOriginCountry(originCountry);
            if (referenceNumber != null && !referenceNumber.isBlank()) {
                watch.setReferenceNumber(referenceNumber);
            }
            if (year != null) watch.setYear(year);
            if (priceUsd != null) watch.setPriceUsd(priceUsd);
            watch.setDescription(description);
            if (youtubeUrl != null) watch.setYoutubeUrl(youtubeUrl);

            if (image != null && !image.isEmpty()) {
                try {
                    watch.setThumbnailUrl(fileStorageService.storeFile(image));
                    watch.setImageLicense("Community Upload");
                } catch (IOException e) {
                    throw new RuntimeException(e);
                }
            }

            return watchRepository.save(watch);
        });
    }

    public List<Watch> searchWatches(String query) {
        return watchRepository.searchWatches(query);
    }
}

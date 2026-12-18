package com.goatwatches.repository;

import com.goatwatches.entity.Vote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VoteRepository extends JpaRepository<Vote, String> {
    Optional<Vote> findByWatchIdAndVoterToken(String watchId, String voterToken);
    List<Vote> findByVoterToken(String voterToken);
    List<Vote> findByWatchId(String watchId);
}

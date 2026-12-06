package com.campusfind.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.campusfind.entity.Claim;

public interface ClaimRepository
        extends JpaRepository<Claim, Integer> {

    List<Claim> findByStatus(
            String status
    );

    List<Claim> findByUserUserId(
            Integer userId
    );

    List<Claim> findByFoundItemFoundItemId(
            Integer foundItemId
    );

    boolean existsByUserUserIdAndFoundItemFoundItemId(
            Integer userId,
            Integer foundItemId
    );

    Optional<Claim> findByFoundItemFoundItemIdAndUserUserId(
            Integer foundItemId,
            Integer userId
    );

    List<Claim> findByFoundItemFoundItemIdAndStatus(
            Integer foundItemId,
            String status
    );

    @Query("""
            SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END
            FROM Claim c
            WHERE c.user.userId = :userId
              AND c.foundItem.relatedLostItem.lostItemId = :lostItemId
              AND LOWER(c.status) IN :statuses
            """)
    boolean existsActiveClaimForLostItem(
            @Param("userId") Integer userId,
            @Param("lostItemId") Integer lostItemId,
            @Param("statuses") List<String> statuses
    );
}


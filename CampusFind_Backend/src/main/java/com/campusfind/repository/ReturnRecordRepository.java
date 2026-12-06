package com.campusfind.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusfind.entity.ReturnRecord;

public interface ReturnRecordRepository
        extends JpaRepository<ReturnRecord, Integer> {

    Optional<ReturnRecord> findByClaimClaimId(
            Integer claimId
    );

    boolean existsByClaimClaimId(
            Integer claimId
    );
}
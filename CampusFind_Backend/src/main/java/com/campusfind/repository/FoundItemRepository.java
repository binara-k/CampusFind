package com.campusfind.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusfind.entity.FoundItem;

public interface FoundItemRepository
        extends JpaRepository<FoundItem, Integer> {

    List<FoundItem> findByStatus(
            String status
    );

    List<FoundItem> findByUserUserId(
            Integer userId
    );

    List<FoundItem> findByCategoryCategoryId(
            Integer categoryId
    );
}
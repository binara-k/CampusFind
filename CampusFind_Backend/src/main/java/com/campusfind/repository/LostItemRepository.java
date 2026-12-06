package com.campusfind.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusfind.entity.LostItem;

public interface LostItemRepository extends JpaRepository<LostItem, Integer> {

    List<LostItem> findByStatus(String status);

    List<LostItem> findByUserUserId(Integer userId);

    List<LostItem> findByCategoryCategoryId(Integer categoryId);

}
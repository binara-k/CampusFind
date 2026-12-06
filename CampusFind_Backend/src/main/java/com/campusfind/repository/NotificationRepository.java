package com.campusfind.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusfind.entity.Notification;

public interface NotificationRepository
        extends JpaRepository<Notification, Integer> {

    List<Notification> findByUserUserIdOrderByCreatedDateDesc(
            Integer userId
    );

    List<Notification> findByUserUserIdAndIsReadOrderByCreatedDateDesc(
            Integer userId,
            Boolean isRead
    );

    long countByUserUserIdAndIsRead(
            Integer userId,
            Boolean isRead
    );

    List<Notification> findTop10ByUserUserIdOrderByCreatedDateDesc(
            Integer userId
    );
}
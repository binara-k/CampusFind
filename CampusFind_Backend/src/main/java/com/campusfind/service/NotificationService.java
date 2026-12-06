package com.campusfind.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.campusfind.entity.AppUser;
import com.campusfind.entity.Notification;
import com.campusfind.repository.AppUserRepository;
import com.campusfind.repository.NotificationRepository;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    public Notification createNotification(
            Notification notification
    ) {

        AppUser user =
                appUserRepository.findById(
                        notification.getUser().getUserId()
                ).orElseThrow(() ->
                        new RuntimeException(
                                "User not found."
                        )
                );

        notification.setUser(user);
        notification.setCreatedDate(LocalDateTime.now());
        notification.setIsRead(false);

        if (
            notification.getActionUrl() == null
        ) {
            notification.setActionUrl("");
        }

        return notificationRepository.save(
                notification
        );
    }

    public Notification createCustomizedNotification(
            Integer userId,
            String message,
            String notificationType,
            String actionUrl
    ) {

        AppUser user =
                appUserRepository.findById(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "User not found."
                                )
                        );

        Notification notification =
                new Notification();

        notification.setUser(user);
        notification.setMessage(message);
        notification.setNotificationType(
                notificationType
        );
        notification.setCreatedDate(
                LocalDateTime.now()
        );
        notification.setIsRead(false);
        notification.setActionUrl(
                actionUrl
        );

        return notificationRepository.save(
                notification
        );
    }

    public List<Notification> getAllNotifications() {

        return notificationRepository.findAll();
    }

    public Notification getNotificationById(
            Integer id
    ) {

        return notificationRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Notification not found."
                        )
                );
    }

    public List<Notification> getNotificationsByUser(
            Integer userId
    ) {

        return notificationRepository
                .findByUserUserIdOrderByCreatedDateDesc(
                        userId
                );
    }

    public List<Notification> getLatestNotifications(
            Integer userId
    ) {

        return notificationRepository
                .findTop10ByUserUserIdOrderByCreatedDateDesc(
                        userId
                );
    }

    public List<Notification> getUnreadNotifications(
            Integer userId
    ) {

        return notificationRepository
                .findByUserUserIdAndIsReadOrderByCreatedDateDesc(
                        userId,
                        false
                );
    }

    public long getUnreadCount(
            Integer userId
    ) {

        return notificationRepository
                .countByUserUserIdAndIsRead(
                        userId,
                        false
                );
    }

    public Notification markAsRead(
            Integer id
    ) {

        Notification notification =
                getNotificationById(id);

        notification.setIsRead(true);

        return notificationRepository.save(
                notification
        );
    }

    public void markAllAsRead(
            Integer userId
    ) {

        List<Notification> notifications =
                getUnreadNotifications(userId);

        notifications.forEach(
                notification ->
                        notification.setIsRead(true)
        );

        notificationRepository.saveAll(
                notifications
        );
    }

    public void deleteNotification(
            Integer id
    ) {

        if (
            !notificationRepository.existsById(id)
        ) {
            throw new RuntimeException(
                    "Notification not found."
            );
        }

        notificationRepository.deleteById(id);
    }

    public void deleteAllNotifications(
            Integer userId
    ) {

        List<Notification> notifications =
                getNotificationsByUser(userId);

        notificationRepository.deleteAll(
                notifications
        );
    }
}
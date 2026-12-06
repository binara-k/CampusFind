package com.campusfind.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.campusfind.entity.Notification;
import com.campusfind.service.NotificationService;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @PostMapping
    public ResponseEntity<Notification> createNotification(
            @RequestBody Notification notification
    ) {

        return ResponseEntity.ok(
                notificationService.createNotification(
                        notification
                )
        );
    }

    @GetMapping
    public ResponseEntity<List<Notification>> getAllNotifications() {

        return ResponseEntity.ok(
                notificationService.getAllNotifications()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<Notification> getNotificationById(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                notificationService.getNotificationById(id)
        );
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Notification>> getNotificationsByUser(
            @PathVariable Integer userId
    ) {

        return ResponseEntity.ok(
                notificationService.getNotificationsByUser(
                        userId
                )
        );
    }

    @GetMapping("/user/{userId}/latest")
    public ResponseEntity<List<Notification>> getLatestNotifications(
            @PathVariable Integer userId
    ) {

        return ResponseEntity.ok(
                notificationService.getLatestNotifications(
                        userId
                )
        );
    }

    @GetMapping("/user/{userId}/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(
            @PathVariable Integer userId
    ) {

        return ResponseEntity.ok(
                notificationService.getUnreadNotifications(
                        userId
                )
        );
    }

    @GetMapping("/user/{userId}/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @PathVariable Integer userId
    ) {

        return ResponseEntity.ok(
                Map.of(
                        "count",
                        notificationService.getUnreadCount(
                                userId
                        )
                )
        );
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Notification> markAsRead(
            @PathVariable Integer id
    ) {

        return ResponseEntity.ok(
                notificationService.markAsRead(id)
        );
    }

    @PutMapping("/user/{userId}/read-all")
    public ResponseEntity<Map<String, String>> markAllAsRead(
            @PathVariable Integer userId
    ) {

        notificationService.markAllAsRead(userId);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "All notifications marked as read."
                )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteNotification(
            @PathVariable Integer id
    ) {

        notificationService.deleteNotification(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Notification deleted successfully."
                )
        );
    }

    @DeleteMapping("/user/{userId}")
    public ResponseEntity<Map<String, String>> deleteAllNotifications(
            @PathVariable Integer userId
    ) {

        notificationService.deleteAllNotifications(userId);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "All notifications deleted successfully."
                )
        );
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(
            RuntimeException exception
    ) {

        return ResponseEntity.badRequest().body(
                Map.of(
                        "message",
                        exception.getMessage()
                )
        );
    }
}
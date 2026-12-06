import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  Router
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  AuthService
} from '../../services/auth';

import {
  DataService,
  Notification
} from '../../services/data.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule
  ],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css'
})
export class NotificationsComponent
  implements OnInit {

  notifications: Notification[] = [];

  selectedFilter:
    'all' |
    'unread' |
    'read' = 'all';

  isLoading = true;
  isMarkingAll = false;
  isDeletingAll = false;

  processingNotificationId:
    number | null = null;

  errorMessage = '';
  successMessage = '';

  showDeleteAllModal = false;

  constructor(
    private dataService: DataService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    if (!this.authService.isLoggedIn()) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'notifications'
          }
        }
      );

      return;
    }

    this.loadNotifications();
  }

  loadNotifications(): void {

    const userId =
      this.authService.getUserId();

    if (!userId) {

      this.errorMessage =
        'Unable to identify the logged-in user.';

      this.isLoading = false;

      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.dataService
      .getNotificationsByUser(userId)
      .pipe(
        finalize(() => {

          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: notifications => {

          this.notifications =
            [...(notifications ?? [])]
              .sort(
                (first, second) =>
                  new Date(
                    second.createdDate
                  ).getTime()
                  -
                  new Date(
                    first.createdDate
                  ).getTime()
              );

          this.notifyUnreadCountChanged();
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to load notifications.'
            );
        }
      });
  }

  get filteredNotifications():
    Notification[] {

    if (
      this.selectedFilter === 'all'
    ) {
      return this.notifications;
    }

    if (
      this.selectedFilter === 'unread'
    ) {
      return this.notifications.filter(
        notification =>
          !notification.isRead
      );
    }

    return this.notifications.filter(
      notification =>
        notification.isRead
    );
  }

  get unreadCount(): number {

    return this.notifications.filter(
      notification =>
        !notification.isRead
    ).length;
  }

  get readCount(): number {

    return this.notifications.filter(
      notification =>
        notification.isRead
    ).length;
  }

  setFilter(
    filter:
      'all' |
      'unread' |
      'read'
  ): void {

    this.selectedFilter = filter;
  }

  openNotification(
    notification: Notification
  ): void {

    if (
      this.processingNotificationId
      !== null
    ) {
      return;
    }

    if (!notification.isRead) {

      this.processingNotificationId =
        notification.notificationId;

      this.dataService
        .markNotificationAsRead(
          notification.notificationId
        )
        .pipe(
          finalize(() => {

            this.processingNotificationId =
              null;

            this.cdr.detectChanges();
          })
        )
        .subscribe({
          next: updatedNotification => {

            this.replaceNotification(
              updatedNotification
            );

            this.notifyUnreadCountChanged();

            this.navigateToAction(
              notification.actionUrl
            );
          },

          error: error => {

            this.errorMessage =
              this.getErrorMessage(
                error,
                'Unable to open this notification.'
              );
          }
        });

      return;
    }

    this.navigateToAction(
      notification.actionUrl
    );
  }

  markAsRead(
    notification: Notification,
    event: Event
  ): void {

    event.stopPropagation();

    if (
      notification.isRead
      ||
      this.processingNotificationId
      !== null
    ) {
      return;
    }

    this.processingNotificationId =
      notification.notificationId;

    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .markNotificationAsRead(
        notification.notificationId
      )
      .pipe(
        finalize(() => {

          this.processingNotificationId =
            null;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: updatedNotification => {

          this.replaceNotification(
            updatedNotification
          );

          this.notifyUnreadCountChanged();

          this.successMessage =
            'Notification marked as read.';
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to mark this notification as read.'
            );
        }
      });
  }

  markAllAsRead(): void {

    const userId =
      this.authService.getUserId();

    if (
      !userId
      ||
      this.isMarkingAll
      ||
      this.unreadCount === 0
    ) {
      return;
    }

    this.isMarkingAll = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .markAllNotificationsAsRead(
        userId
      )
      .pipe(
        finalize(() => {

          this.isMarkingAll = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          this.notifications =
            this.notifications.map(
              notification => ({
                ...notification,
                isRead: true
              })
            );

          this.notifyUnreadCountChanged();

          this.successMessage =
            response.message
            ||
            'All notifications marked as read.';
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to mark all notifications as read.'
            );
        }
      });
  }

  deleteNotification(
    notification: Notification,
    event: Event
  ): void {

    event.stopPropagation();

    if (
      this.processingNotificationId
      !== null
    ) {
      return;
    }

    this.processingNotificationId =
      notification.notificationId;

    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .deleteNotification(
        notification.notificationId
      )
      .pipe(
        finalize(() => {

          this.processingNotificationId =
            null;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          this.notifications =
            this.notifications.filter(
              currentNotification =>
                currentNotification
                  .notificationId
                !==
                notification.notificationId
            );

          this.notifyUnreadCountChanged();

          this.successMessage =
            response.message
            ||
            'Notification deleted successfully.';
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to delete this notification.'
            );
        }
      });
  }

  openDeleteAllModal(): void {

    if (
      this.notifications.length === 0
    ) {
      return;
    }

    this.showDeleteAllModal = true;

    document.body.style.overflow =
      'hidden';
  }

  closeDeleteAllModal(): void {

    if (this.isDeletingAll) {
      return;
    }

    this.showDeleteAllModal = false;

    document.body.style.overflow =
      '';
  }

  deleteAllNotifications(): void {

    const userId =
      this.authService.getUserId();

    if (
      !userId
      ||
      this.isDeletingAll
    ) {
      return;
    }

    this.isDeletingAll = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .deleteAllNotifications(
        userId
      )
      .pipe(
        finalize(() => {

          this.isDeletingAll = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          this.notifications = [];

          this.notifyUnreadCountChanged();

          this.showDeleteAllModal = false;

          document.body.style.overflow =
            '';

          this.successMessage =
            response.message
            ||
            'All notifications deleted successfully.';
        },

        error: error => {

          this.showDeleteAllModal = false;

          document.body.style.overflow =
            '';

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to delete all notifications.'
            );
        }
      });
  }

  getNotificationIcon(
    notificationType: string
  ): string {

    const type =
      this.normalizeType(
        notificationType
      );

    if (
      type.includes('approved')
    ) {
      return 'bi-check-circle';
    }

    if (
      type.includes('rejected')
    ) {
      return 'bi-x-circle';
    }

    if (
      type.includes('returned')
    ) {
      return 'bi-arrow-repeat';
    }

    if (
      type.includes('finder')
      ||
      type.includes('confirmation')
    ) {
      return 'bi-box-seam';
    }

    if (
      type.includes('submitted')
    ) {
      return 'bi-file-earmark-check';
    }

    if (
      type.includes('match')
    ) {
      return 'bi-search';
    }

    return 'bi-bell';
  }

  getNotificationClass(
    notificationType: string
  ): string {

    const type =
      this.normalizeType(
        notificationType
      );

    if (
      type.includes('approved')
      ||
      type.includes('returned')
    ) {
      return 'green-icon';
    }

    if (
      type.includes('rejected')
    ) {
      return 'red-icon';
    }

    if (
      type.includes('finder')
      ||
      type.includes('confirmation')
    ) {
      return 'blue-icon';
    }

    if (
      type.includes('submitted')
    ) {
      return 'orange-icon';
    }

    return 'purple-icon';
  }

  isProcessing(
    notification: Notification
  ): boolean {

    return (
      this.processingNotificationId
      === notification.notificationId
    );
  }

  private replaceNotification(
    updatedNotification: Notification
  ): void {

    this.notifications =
      this.notifications.map(
        notification =>
          notification.notificationId
          ===
          updatedNotification.notificationId
            ? updatedNotification
            : notification
      );
  }

  private navigateToAction(
    actionUrl:
      string | null | undefined
  ): void {

    if (
      !actionUrl
      ||
      actionUrl.trim() === ''
    ) {
      return;
    }

    this.router.navigateByUrl(
      actionUrl
    );
  }

  private notifyUnreadCountChanged(): void {

    window.dispatchEvent(
      new CustomEvent<number>(
        'notification-count-changed',
        {
          detail: this.unreadCount
        }
      )
    );
  }

  private normalizeType(
    notificationType:
      string | null | undefined
  ): string {

    return (
      notificationType ?? ''
    )
      .trim()
      .toLowerCase();
  }

  private getErrorMessage(
    error: any,
    fallback: string
  ): string {

    if (error?.status === 0) {

      return 'Unable to connect to the backend.';
    }

    return (
      error?.error?.message
      ||
      fallback
    );
  }
}
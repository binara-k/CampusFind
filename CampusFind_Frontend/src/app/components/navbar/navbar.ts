import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';

import {
  Subject,
  filter,
  interval,
  startWith,
  takeUntil
} from 'rxjs';

import {
  AuthService
} from '../../services/auth';

import {
  DataService
} from '../../services/data.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class NavbarComponent
  implements OnInit, OnDestroy {

  dropdownOpen = false;
  mobileMenuOpen = false;

  showLogoutModal = false;
  showLogoutSuccess = false;

  unreadNotificationCount = 0;
  isLoadingNotificationCount = false;

  profileImageFailed = false;

  private readonly destroy$ =
    new Subject<void>();

  private logoutMessageTimer:
    ReturnType<typeof setTimeout> | null = null;

  constructor(
    public authService: AuthService,
    private dataService: DataService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    this.router.events
      .pipe(
        filter(
          event =>
            event instanceof NavigationEnd
        ),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {

        this.profileImageFailed = false;
        this.closeDropdown();
        this.closeMobileMenu();
        this.loadUnreadNotificationCount();
      });

    interval(30000)
      .pipe(
        startWith(0),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {

        this.loadUnreadNotificationCount();
      });
  }

  ngOnDestroy(): void {

    this.destroy$.next();
    this.destroy$.complete();

    if (this.logoutMessageTimer) {

      clearTimeout(
        this.logoutMessageTimer
      );
    }

    document.body.style.overflow = '';
  }

  toggleMobileMenu(
    event: MouseEvent
  ): void {

    event.stopPropagation();

    this.closeDropdown();

    this.mobileMenuOpen =
      !this.mobileMenuOpen;

    this.updateBodyScroll();
  }

  closeMobileMenu(): void {

    this.mobileMenuOpen = false;
    this.updateBodyScroll();
  }

  openLogoutFromMobileMenu(): void {

    this.closeMobileMenu();
    this.openLogoutConfirmation();
  }

  loadUnreadNotificationCount(): void {

    if (
      !this.authService.isLoggedIn()
    ) {
      this.unreadNotificationCount = 0;
      return;
    }

    const userId =
      this.authService.getUserId();

    if (!userId) {
      this.unreadNotificationCount = 0;
      return;
    }

    this.isLoadingNotificationCount = true;

    this.dataService
      .getUnreadNotificationCount(userId)
      .subscribe({
        next: response => {

          this.unreadNotificationCount =
            response.count ?? 0;

          this.isLoadingNotificationCount =
            false;

          this.cdr.detectChanges();
        },

        error: () => {

          this.isLoadingNotificationCount =
            false;

          this.cdr.detectChanges();
        }
      });
  }

  get notificationBadgeText(): string {

    if (
      this.unreadNotificationCount > 99
    ) {
      return '99+';
    }

    return this.unreadNotificationCount
      .toString();
  }

  get profileImageUrl(): string | null {

    if (this.profileImageFailed) {
      return null;
    }

    const currentUser =
      this.authService.getCurrentUser();

    if (!currentUser?.profileImageUrl) {
      return null;
    }

    return this.dataService.getImageUrl(
      currentUser.profileImageUrl
    );
  }

  handleProfileImageError(): void {

    this.profileImageFailed = true;
  }

  toggleDropdown(
    event: MouseEvent
  ): void {

    event.stopPropagation();

    this.closeMobileMenu();

    this.dropdownOpen =
      !this.dropdownOpen;

    if (this.dropdownOpen) {
      this.loadUnreadNotificationCount();
    }
  }

  closeDropdown(): void {

    this.dropdownOpen = false;
  }

  openProfile(): void {

    if (
      this.authService.isLoggedIn()
    ) {
      this.closeDropdown();
      this.closeMobileMenu();

      this.router.navigate([
        '/profile'
      ]);

      return;
    }

    this.dropdownOpen = true;
  }

  openNotifications(): void {

    this.closeDropdown();
    this.closeMobileMenu();

    this.router.navigate([
      '/notifications'
    ]);
  }

  openLogoutConfirmation(): void {

    this.closeDropdown();
    this.closeMobileMenu();

    this.showLogoutModal = true;

    this.updateBodyScroll();
  }

  cancelLogout(): void {

    this.showLogoutModal = false;
    this.updateBodyScroll();
  }

  confirmLogout(): void {

    this.authService.logout();

    this.showLogoutModal = false;
    this.dropdownOpen = false;
    this.mobileMenuOpen = false;
    this.unreadNotificationCount = 0;
    this.profileImageFailed = false;

    this.updateBodyScroll();

    this.router.navigate(['/']);

    this.showLogoutSuccess = true;

    if (this.logoutMessageTimer) {

      clearTimeout(
        this.logoutMessageTimer
      );
    }

    this.logoutMessageTimer =
      setTimeout(() => {

        this.showLogoutSuccess =
          false;

      }, 3500);
  }

  closeLogoutMessage(): void {

    this.showLogoutSuccess = false;

    if (this.logoutMessageTimer) {

      clearTimeout(
        this.logoutMessageTimer
      );

      this.logoutMessageTimer = null;
    }
  }

  private updateBodyScroll(): void {

    document.body.style.overflow =
      this.mobileMenuOpen ||
      this.showLogoutModal
        ? 'hidden'
        : '';
  }

  @HostListener(
    'window:notification-count-changed',
    ['$event']
  )
  updateNotificationCountImmediately(
    event: Event
  ): void {

    const customEvent =
      event as CustomEvent<number>;

    if (
      typeof customEvent.detail ===
      'number'
    ) {

      this.unreadNotificationCount =
        Math.max(
          0,
          customEvent.detail
        );

      this.cdr.detectChanges();

      return;
    }

    this.loadUnreadNotificationCount();
  }

  @HostListener('window:focus')
  refreshNotificationCount(): void {

    this.loadUnreadNotificationCount();
  }

  @HostListener('window:resize')
  closeMobileMenuOnDesktop(): void {

    if (
      window.innerWidth > 800 &&
      this.mobileMenuOpen
    ) {
      this.closeMobileMenu();
    }
  }

  @HostListener('document:click')
  closeDropdownWhenClickingOutside():
    void {

    this.closeDropdown();
  }

  @HostListener(
    'document:keydown.escape'
  )
  closeWithEscapeKey(): void {

    this.closeDropdown();

    if (this.mobileMenuOpen) {
      this.closeMobileMenu();
    }

    if (this.showLogoutModal) {
      this.cancelLogout();
    }
  }
}

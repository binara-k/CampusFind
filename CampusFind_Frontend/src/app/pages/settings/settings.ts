
import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  FormsModule
} from '@angular/forms';

import {
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  AuthService,
  LoggedInUser
} from '../../services/auth';

import {
  ChangePasswordRequest,
  DataService,
  UpdateProfileRequest,
  User
} from '../../services/data.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.css'
})
export class SettingsComponent implements OnInit {

  user: User | null = null;

  profileForm = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: ''
  };

  passwordForm = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  activeSection:
    'profile' |
    'password' |
    'account' = 'profile';

  isLoading = true;
  isSavingProfile = false;
  isChangingPassword = false;
  isDeactivating = false;

  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  showDeactivateModal = false;

  profileSubmitted = false;
  passwordSubmitted = false;

  successMessage = '';
  infoMessage = '';
  errorMessage = '';

  private originalProfileForm = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: ''
  };

  constructor(
    private dataService: DataService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    const currentUser =
      this.authService.getCurrentUser();

    if (!currentUser) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'settings'
          }
        }
      );

      return;
    }

    this.loadUser(currentUser.userId);
  }

  loadUser(userId: number): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.dataService
      .getUserById(userId)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: user => {

          this.user = user;

          this.profileForm =
            this.createProfileForm(user);

          this.originalProfileForm = {
            ...this.profileForm
          };

          this.updateStoredUser(user);
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to load your account settings.'
            );
        }

      });
  }

  setSection(
    section: 'profile' | 'password' | 'account'
  ): void {

    this.activeSection = section;

    this.successMessage = '';
    this.infoMessage = '';
    this.errorMessage = '';
  }

  saveProfile(): void {

    this.profileSubmitted = true;

    this.successMessage = '';
    this.infoMessage = '';
    this.errorMessage = '';

    if (!this.user) {
      return;
    }

    if (!this.hasProfileChanges) {

      this.profileSubmitted = false;

      this.infoMessage =
        'No changes to save.';

      this.scrollToTop();
      return;
    }

    if (!this.isProfileFormValid()) {
      return;
    }

    const request: UpdateProfileRequest = {

      firstName:
        this.profileForm.firstName.trim(),

      lastName:
        this.profileForm.lastName.trim(),

      email:
        this.profileForm.email
          .trim()
          .toLowerCase(),

      phoneNumber:
        this.profileForm.phoneNumber.trim() || null
    };

    this.isSavingProfile = true;

    this.dataService
      .updateProfile(
        this.user.userId,
        request
      )
      .pipe(
        finalize(() => {
          this.isSavingProfile = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: updatedUser => {

          this.user = updatedUser;

          this.profileForm =
            this.createProfileForm(updatedUser);

          this.originalProfileForm = {
            ...this.profileForm
          };

          this.profileSubmitted = false;

          this.updateStoredUser(updatedUser);

          this.successMessage =
            'Profile information updated successfully.';

          this.scrollToTop();
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to update your profile.'
            );

          this.scrollToTop();
        }

      });
  }

  changePassword(): void {

    this.passwordSubmitted = true;

    this.successMessage = '';
    this.infoMessage = '';
    this.errorMessage = '';

    if (
      !this.user ||
      !this.isPasswordFormValid()
    ) {
      return;
    }

    const request: ChangePasswordRequest = {

      currentPassword:
        this.passwordForm.currentPassword,

      newPassword:
        this.passwordForm.newPassword,

      confirmPassword:
        this.passwordForm.confirmPassword
    };

    this.isChangingPassword = true;

    this.dataService
      .changePassword(
        this.user.userId,
        request
      )
      .pipe(
        finalize(() => {
          this.isChangingPassword = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: response => {

          this.passwordForm = {
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          };

          this.passwordSubmitted = false;

          this.showCurrentPassword = false;
          this.showNewPassword = false;
          this.showConfirmPassword = false;

          this.successMessage =
            response.message ||
            'Password changed successfully.';

          this.scrollToTop();
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to change your password.'
            );

          this.scrollToTop();
        }

      });
  }

  openDeactivateModal(): void {

    if (
      !this.user ||
      this.user.role.toLowerCase() === 'admin'
    ) {
      return;
    }

    this.showDeactivateModal = true;

    document.body.style.overflow = 'hidden';
  }

  closeDeactivateModal(): void {

    if (this.isDeactivating) {
      return;
    }

    this.showDeactivateModal = false;

    document.body.style.overflow = '';
  }

  deactivateAccount(): void {

    if (
      !this.user ||
      this.isDeactivating
    ) {
      return;
    }

    this.isDeactivating = true;

    this.errorMessage = '';
    this.infoMessage = '';
    this.successMessage = '';

    this.dataService
      .deactivateAccount(this.user.userId)
      .pipe(
        finalize(() => {
          this.isDeactivating = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: () => {

          this.showDeactivateModal = false;

          document.body.style.overflow = '';

          this.authService.logout();

          this.router.navigate(
            ['/login'],
            {
              queryParams: {
                account: 'deactivated'
              }
            }
          );
        },

        error: error => {

          this.showDeactivateModal = false;

          document.body.style.overflow = '';

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to deactivate your account.'
            );

          this.scrollToTop();
        }

      });
  }

  resetProfileForm(): void {

    if (!this.user) {
      return;
    }

    this.profileForm = {
      ...this.originalProfileForm
    };

    this.profileSubmitted = false;

    this.successMessage = '';
    this.infoMessage = '';
    this.errorMessage = '';
  }

  get hasProfileChanges(): boolean {

    return (
      this.normalizeText(this.profileForm.firstName) !==
        this.normalizeText(this.originalProfileForm.firstName) ||

      this.normalizeText(this.profileForm.lastName) !==
        this.normalizeText(this.originalProfileForm.lastName) ||

      this.normalizeEmail(this.profileForm.email) !==
        this.normalizeEmail(this.originalProfileForm.email) ||

      this.normalizePhone(this.profileForm.phoneNumber) !==
        this.normalizePhone(this.originalProfileForm.phoneNumber)
    );
  }

  getFullName(): string {

    if (!this.user) {
      return '';
    }

    return `${this.user.firstName} ${this.user.lastName}`.trim();
  }

  getInitials(): string {

    if (!this.user) {
      return '';
    }

    return (
      (this.user.firstName?.charAt(0) ?? '') +
      (this.user.lastName?.charAt(0) ?? '')
    ).toUpperCase();
  }

  get profileImageUrl(): string | null {

    if (!this.user?.profileImageUrl) {
      return null;
    }

    return this.dataService.getImageUrl(
      this.user.profileImageUrl
    );
  }

  get firstNameInvalid(): boolean {

    return (
      this.profileSubmitted &&
      (
        !this.profileForm.firstName.trim() ||
        this.profileForm.firstName.trim().length > 50
      )
    );
  }

  get lastNameInvalid(): boolean {

    return (
      this.profileSubmitted &&
      (
        !this.profileForm.lastName.trim() ||
        this.profileForm.lastName.trim().length > 50
      )
    );
  }

  get emailInvalid(): boolean {

    const email =
      this.profileForm.email.trim();

    return (
      this.profileSubmitted &&
      (
        !email ||
        email.length > 100 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      )
    );
  }

  get phoneInvalid(): boolean {

    const phone =
      this.profileForm.phoneNumber.trim();

    return (
      this.profileSubmitted &&
      phone.length > 0 &&
      !/^[0-9+\-\s]{9,15}$/.test(phone)
    );
  }

  get currentPasswordInvalid(): boolean {

    return (
      this.passwordSubmitted &&
      !this.passwordForm.currentPassword
    );
  }

  get newPasswordInvalid(): boolean {

    const password =
      this.passwordForm.newPassword;

    return (
      this.passwordSubmitted &&
      (
        password.length < 8 ||
        password.length > 64 ||
        !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/.test(password)
      )
    );
  }

  get confirmPasswordInvalid(): boolean {

    return (
      this.passwordSubmitted &&
      (
        !this.passwordForm.confirmPassword ||
        this.passwordForm.confirmPassword !==
          this.passwordForm.newPassword
      )
    );
  }

  private isProfileFormValid(): boolean {

    return (
      !this.firstNameInvalid &&
      !this.lastNameInvalid &&
      !this.emailInvalid &&
      !this.phoneInvalid
    );
  }

  private isPasswordFormValid(): boolean {

    return (
      !this.currentPasswordInvalid &&
      !this.newPasswordInvalid &&
      !this.confirmPasswordInvalid
    );
  }

  private createProfileForm(
    user: User
  ): {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
  } {

    return {
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      email: user.email ?? '',
      phoneNumber: user.phoneNumber ?? ''
    };
  }

  private normalizeText(value: string): string {

    return value
      .trim()
      .replace(/\s+/g, ' ');
  }

  private normalizeEmail(value: string): string {

    return this.normalizeText(value).toLowerCase();
  }

  private normalizePhone(value: string): string {

    return value
      .trim()
      .replace(/\s+/g, ' ');
  }

  private updateStoredUser(user: User): void {

    this.authService.updateCurrentUser(
      user as LoggedInUser
    );
  }

  private scrollToTop(): void {

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  private getErrorMessage(
    error: any,
    fallback: string
  ): string {

    if (error?.status === 0) {
      return 'Unable to connect to the backend.';
    }

    return (
      error?.error?.message ||
      fallback
    );
  }

}

import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnInit,
  ViewChild
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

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
  DataService,
  User
} from '../../services/data.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class ProfileComponent
  implements OnInit {

  @ViewChild('profileImageInput')
  profileImageInput?:
    ElementRef<HTMLInputElement>;

  user: User | null = null;

  isLoading = true;
  isUploadingImage = false;
  isRemovingImage = false;

  profileImageFailed = false;

  errorMessage = '';
  successMessage = '';

  selectedImagePreview:
    string | null = null;

  constructor(
    private authService: AuthService,
    private dataService: DataService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    const loggedInUser =
      this.authService.getCurrentUser();

    if (!loggedInUser) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'profile'
          }
        }
      );

      return;
    }

    this.user =
      loggedInUser as User;

    this.loadLatestUserDetails(
      loggedInUser.userId
    );
  }

  loadLatestUserDetails(
    userId: number
  ): void {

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
        next: response => {

          this.user = response;
          this.profileImageFailed = false;

          this.saveUpdatedUser(
            response
          );
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to load your profile information.'
            );
        }
      });
  }

  openImageSelector(): void {

    if (
      this.isUploadingImage
      ||
      this.isRemovingImage
    ) {
      return;
    }

    this.profileImageInput
      ?.nativeElement
      .click();
  }

  handleImageSelection(
    event: Event
  ): void {

    const input =
      event.target as HTMLInputElement;

    const file =
      input.files?.[0];

    if (!file) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (
      ![
        'image/jpeg',
        'image/png',
        'image/webp'
      ].includes(file.type)
    ) {
      this.errorMessage =
        'Only JPG, PNG and WEBP images are allowed.';

      input.value = '';

      return;
    }

    if (
      file.size >
      5 * 1024 * 1024
    ) {
      this.errorMessage =
        'Profile image must be smaller than 5 MB.';

      input.value = '';

      return;
    }

    const reader =
      new FileReader();

    reader.onload = () => {

      this.selectedImagePreview =
        reader.result as string;

      this.cdr.detectChanges();
    };

    reader.readAsDataURL(file);

    this.uploadProfileImage(file);
  }

  uploadProfileImage(
    file: File
  ): void {

    if (!this.user) {
      return;
    }

    this.isUploadingImage = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .uploadProfileImage(
        this.user.userId,
        file
      )
      .pipe(
        finalize(() => {

          this.isUploadingImage =
            false;

          this.selectedImagePreview =
            null;

          if (
            this.profileImageInput
          ) {
            this.profileImageInput
              .nativeElement
              .value = '';
          }

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          if (!this.user) {
            return;
          }

          this.user = {
            ...this.user,
            profileImageUrl:
              response.profileImageUrl
          };

          this.profileImageFailed =
            false;

          this.saveUpdatedUser(
            this.user
          );

          this.successMessage =
            response.message
            ||
            'Profile image uploaded successfully.';
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to upload the profile image.'
            );
        }
      });
  }

  removeProfileImage(): void {

    if (
      !this.user
      ||
      !this.user.profileImageUrl
      ||
      this.isRemovingImage
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        'Are you sure you want to remove your profile image?'
      );

    if (!confirmed) {
      return;
    }

    this.isRemovingImage = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .removeProfileImage(
        this.user.userId
      )
      .pipe(
        finalize(() => {

          this.isRemovingImage =
            false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          if (!this.user) {
            return;
          }

          this.user = {
            ...this.user,
            profileImageUrl: null
          };

          this.profileImageFailed =
            false;

          this.saveUpdatedUser(
            this.user
          );

          this.successMessage =
            response.message
            ||
            'Profile image removed successfully.';
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to remove the profile image.'
            );
        }
      });
  }

  get profileImageUrl():
    string | null {

    if (
      this.selectedImagePreview
    ) {
      return this.selectedImagePreview;
    }

    if (
      !this.user?.profileImageUrl
      ||
      this.profileImageFailed
    ) {
      return null;
    }

    return this.dataService
      .getImageUrl(
        this.user.profileImageUrl
      );
  }

  handleProfileImageError(): void {

    this.profileImageFailed = true;
  }

  getFullName(): string {

    if (!this.user) {
      return '';
    }

    return (
      `${this.user.firstName} ${this.user.lastName}`
    ).trim();
  }

  getInitials(): string {

    if (!this.user) {
      return '';
    }

    const firstInitial =
      this.user.firstName
        ?.charAt(0) || '';

    const lastInitial =
      this.user.lastName
        ?.charAt(0) || '';

    return (
      firstInitial +
      lastInitial
    ).toUpperCase();
  }

  getFormattedPhoneNumber(): string {

    if (!this.user?.phoneNumber) {
      return 'Not provided';
    }

    return this.user.phoneNumber;
  }

  private saveUpdatedUser(
    user: User
  ): void {

    const rememberMe =
      localStorage.getItem(
        'loggedInUser'
      ) !== null;

    this.authService.saveUser(
      user as LoggedInUser,
      rememberMe
    );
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
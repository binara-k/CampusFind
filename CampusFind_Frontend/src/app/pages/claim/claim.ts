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
  HttpClient
} from '@angular/common/http';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  AuthService,
  LoggedInUser
} from '../../services/auth';

interface Category {
  categoryId: number;
  categoryName: string;
}

interface FoundItemUser {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

interface FoundItemResponse {
  foundItemId: number;
  itemName: string;
  description: string;
  foundDate: string;
  foundLocation: string;
  reportDate: string;
  storageLocation: string | null;
  status: string;
  imageUrl: string | null;
  user: FoundItemUser;
  category: Category;
}

interface ClaimForm {
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string;
  proof: string;
}

@Component({
  selector: 'app-claim',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './claim.html',
  styleUrl: './claim.css'
})
export class ClaimComponent
  implements OnInit {

  item:
    FoundItemResponse | null = null;

  currentUser:
    LoggedInUser | null = null;

  foundItemId = 0;

  form: ClaimForm = {
    claimantName: '',
    claimantEmail: '',
    claimantPhone: '',
    proof: ''
  };

  submittedAttempt = false;

  isLoading = true;
  isSubmitting = false;

  errorMessage = '';
  successMessage = '';

  imageFailed = false;

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    this.foundItemId =
      Number(
        this.route.snapshot
          .paramMap
          .get('id')
      );

    if (
      !this.foundItemId ||
      Number.isNaN(
        this.foundItemId
      )
    ) {

      this.errorMessage =
        'Invalid found item.';

      this.isLoading = false;

      return;
    }

    if (
      !this.authService
        .isLoggedIn()
    ) {

      this.redirectToLogin();

      return;
    }

    this.currentUser =
      this.authService
        .getCurrentUser();

    if (!this.currentUser) {

      this.redirectToLogin();

      return;
    }

    this.fillUserDetails();

    this.loadFoundItem();
  }

  private fillUserDetails(): void {

    if (!this.currentUser) {
      return;
    }

    this.form.claimantName =
      (
        `${this.currentUser.firstName ?? ''} ` +
        `${this.currentUser.lastName ?? ''}`
      ).trim();

    this.form.claimantEmail =
      this.currentUser.email || '';

    this.form.claimantPhone =
      this.currentUser.phoneNumber || '';
  }

  private redirectToLogin(): void {

    this.router.navigate(
      ['/login'],
      {
        queryParams: {
          reason: 'claim',
          returnUrl:
            `/claim/${this.foundItemId}`
        }
      }
    );
  }

  loadFoundItem(): void {

    this.isLoading = true;
    this.errorMessage = '';
    this.imageFailed = false;

    this.http
      .get<FoundItemResponse>(
        `${this.backendUrl}/api/found-items/${this.foundItemId}`
      )
      .pipe(
        finalize(() => {

          this.isLoading = false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: item => {

          this.item = item;

          if (
            item.status
              ?.toLowerCase() !==
            'available'
          ) {

            this.errorMessage =
              'This item is no longer available for claiming.';
          }

          if (
            item.user?.userId ===
            this.currentUser?.userId
          ) {

            this.errorMessage =
              'You cannot claim an item that you reported as found.';
          }

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Failed to load found item:',
            error
          );

          this.item = null;

          this.errorMessage =
            error?.status === 0
              ? 'Unable to connect to the backend.'
              : 'Unable to load the selected found item.';

          this.cdr.detectChanges();
        }
      });
  }

  submitClaim(): void {

    this.submittedAttempt = true;
    this.errorMessage = '';
    this.successMessage = '';

    const claimantName =
      this.form.claimantName
        .trim();

    const claimantEmail =
      this.form.claimantEmail
        .trim();

    const claimantPhone =
      this.form.claimantPhone
        .trim();

    const proof =
      this.form.proof
        .trim();

    if (!claimantName) {

      this.errorMessage =
        'Claimant name is required.';

      this.scrollToTop();

      return;
    }

    if (
      claimantName.length < 2
    ) {

      this.errorMessage =
        'Claimant name must contain at least 2 characters.';

      this.scrollToTop();

      return;
    }

    if (!claimantEmail) {

      this.errorMessage =
        'Email address is required.';

      this.scrollToTop();

      return;
    }

    if (
      !this.isValidEmail(
        claimantEmail
      )
    ) {

      this.errorMessage =
        'Please enter a valid email address.';

      this.scrollToTop();

      return;
    }

    if (
      claimantPhone &&
      !this.isValidPhoneNumber(
        claimantPhone
      )
    ) {

      this.errorMessage =
        'Please enter a valid phone number.';

      this.scrollToTop();

      return;
    }

    if (!proof) {

      this.errorMessage =
        'Proof information is required.';

      this.scrollToTop();

      return;
    }

    if (
      proof.length < 50
    ) {

      this.errorMessage =
        'Proof information must contain at least 50 characters.';

      this.scrollToTop();

      return;
    }

    if (
      !this.item ||
      !this.currentUser
    ) {

      this.errorMessage =
        'Unable to submit the claim because required information is missing.';

      this.scrollToTop();

      return;
    }

    if (
      this.item.status
        ?.toLowerCase() !==
      'available'
    ) {

      this.errorMessage =
        'This item is no longer available for claiming.';

      this.scrollToTop();

      return;
    }

    if (
      this.item.user?.userId ===
      this.currentUser.userId
    ) {

      this.errorMessage =
        'You cannot claim an item that you reported as found.';

      this.scrollToTop();

      return;
    }

    const request = {
      proofDescription:
        proof,

      claimantName:
        claimantName,

      claimantEmail:
        claimantEmail,

      claimantPhone:
        claimantPhone,

      userId:
        this.currentUser.userId,

      foundItemId:
        this.item.foundItemId
    };

    this.isSubmitting = true;

    this.http
      .post(
        `${this.backendUrl}/api/claims`,
        request
      )
      .pipe(
        finalize(() => {

          this.isSubmitting = false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {

          this.successMessage =
            'Your claim was submitted successfully and is now pending review.';

          if (this.item) {
            this.item.status =
              'Claimed';
          }

          this.scrollToTop();

          setTimeout(() => {

            this.router.navigate([
              '/my-claims'
            ]);

          }, 1200);
        },

        error: error => {

          console.error(
            'Claim submission failed:',
            error
          );

          if (
            this.authService
              .isSuspendedAccountError(error) ||
            this.authService
              .isInactiveAccountError(error)
          ) {

            const message =
              this.authService
                .getBackendErrorMessage(error);

            this.authService.logout();

            window.alert(message);

            this.router.navigate(
              ['/login'],
              {
                queryParams: {
                  reason: 'account-restricted'
                }
              }
            );

            return;
          }

          if (
            error?.status === 0
          ) {

            this.errorMessage =
              'Unable to connect to the backend.';

          } else if (
            typeof error?.error ===
            'string'
          ) {

            this.errorMessage =
              error.error;

          } else if (
            error?.error?.message
          ) {

            this.errorMessage =
              error.error.message;

          } else {

            this.errorMessage =
              'Unable to submit your claim.';
          }

          this.scrollToTop();

          this.cdr.detectChanges();
        }
      });
  }

  private isValidEmail(
    email: string
  ): boolean {

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return emailPattern.test(
      email
    );
  }

  private isValidPhoneNumber(
    phoneNumber: string
  ): boolean {

    const phonePattern =
      /^[0-9+\-\s]{9,15}$/;

    return phonePattern.test(
      phoneNumber
    );
  }

  private scrollToTop(): void {

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  getImageUrl(
    imageUrl:
      string | null
  ): string {

    if (!imageUrl) {
      return '';
    }

    if (
      imageUrl.startsWith(
        'http://'
      ) ||
      imageUrl.startsWith(
        'https://'
      ) ||
      imageUrl.startsWith(
        'data:'
      )
    ) {

      return imageUrl;
    }

    if (
      imageUrl.startsWith('/')
    ) {

      return (
        `${this.backendUrl}${imageUrl}`
      );
    }

    return (
      `${this.backendUrl}/${imageUrl}`
    );
  }

  handleImageError(): void {

    this.imageFailed = true;
  }

  get fullName(): string {

    return this.form
      .claimantName
      .trim();
  }

  get proofInvalid(): boolean {

    return (
      this.submittedAttempt &&
      this.form.proof
        .trim()
        .length < 50
    );
  }

  get claimantNameInvalid():
    boolean {

    return (
      this.submittedAttempt &&
      this.form.claimantName
        .trim()
        .length < 2
    );
  }

  get claimantEmailInvalid():
    boolean {

    const email =
      this.form.claimantEmail
        .trim();

    return (
      this.submittedAttempt &&
      (
        !email ||
        !this.isValidEmail(email)
      )
    );
  }

  get claimantPhoneInvalid():
    boolean {

    const phone =
      this.form.claimantPhone
        .trim();

    return (
      this.submittedAttempt &&
      Boolean(phone) &&
      !this.isValidPhoneNumber(
        phone
      )
    );
  }

  get canSubmit(): boolean {

    return Boolean(
      this.item &&
      this.currentUser &&
      this.item.status
        ?.toLowerCase() ===
        'available' &&
      this.item.user?.userId !==
        this.currentUser.userId &&
      this.form.claimantName
        .trim()
        .length >= 2 &&
      this.isValidEmail(
        this.form.claimantEmail
          .trim()
      ) &&
      (
        !this.form.claimantPhone
          .trim()
        ||
        this.isValidPhoneNumber(
          this.form.claimantPhone
            .trim()
        )
      ) &&
      this.form.proof
        .trim()
        .length >= 50
    );
  }
}
import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  FormsModule,
  NgForm
} from '@angular/forms';

import {
  HttpClient,
  HttpClientModule
} from '@angular/common/http';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize,
  map,
  Observable,
  of,
  switchMap
} from 'rxjs';

import {
  AuthService
} from '../../services/auth';

interface Category {
  categoryId: number;
  categoryName: string;
  description?: string;
}

interface LoggedInUser {
  userId: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
}

interface LostItemRequestDTO {
  itemName: string;
  description: string;
  lostDate: string;
  lostLocation: string;
  userId: number;
  categoryId: number;
  imageUrl: string | null;
}

@Component({
  selector: 'app-report-lost',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterLink
  ],

  templateUrl: './report-lost.html',
  styleUrl: './report-lost.css'
})
export class ReportLostComponent
  implements OnInit {

  readonly minimumDescriptionLength =
    75;

  readonly maximumDescriptionLength =
    500;

  showSuccessModal = false;

  categories: Category[] = [];

  loggedInUser:
    LoggedInUser | null = null;

  submittedAttempt = false;
  submittedSuccessfully = false;

  isLoadingCategories = true;
  isSubmitting = false;

  categoryErrorMessage = '';
  errorMessage = '';

  selectedImage:
    File | null = null;

  imagePreview:
    string | null = null;

  imageErrorMessage = '';

  form = {
    name: '',
    categoryId: '',
    description: '',
    date: '',
    time: '',
    location: ''
  };

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
    private router: Router,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    if (!this.checkLoggedInUser()) {
      return;
    }

    this.loadCategories();
  }

  get descriptionLength(): number {

    return this.form.description
      .trim()
      .length;
  }

  get descriptionRemaining(): number {

    return Math.max(
      0,
      this.minimumDescriptionLength -
      this.descriptionLength
    );
  }

  get descriptionIsLongEnough():
    boolean {

    return (
      this.descriptionLength >=
      this.minimumDescriptionLength
    );
  }

  private checkLoggedInUser():
    boolean {

    const savedUser =
      localStorage.getItem(
        'loggedInUser'
      )
      ??
      sessionStorage.getItem(
        'loggedInUser'
      );

    if (!savedUser) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'report-lost'
          }
        }
      );

      return false;
    }

    try {

      const parsedUser =
        JSON.parse(
          savedUser
        ) as LoggedInUser;

      if (!parsedUser.userId) {

        throw new Error(
          'The stored user does not contain a userId.'
        );
      }

      this.loggedInUser =
        parsedUser;

      return true;

    } catch (error) {

      console.error(
        'Invalid logged-in user data:',
        error
      );

      localStorage.removeItem(
        'loggedInUser'
      );

      sessionStorage.removeItem(
        'loggedInUser'
      );

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'report-lost'
          }
        }
      );

      return false;
    }
  }

  loadCategories(): void {

    this.isLoadingCategories = true;
    this.categoryErrorMessage = '';

    this.http
      .get<Category[]>(
        `${this.backendUrl}/api/categories`
      )
      .pipe(
        finalize(() => {

          this.isLoadingCategories =
            false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          this.categories =
            Array.isArray(response)
              ? response
              : [];

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Failed to load categories:',
            error
          );

          this.categories = [];

          this.categoryErrorMessage =
            'Unable to load categories. Please check whether the backend is running.';

          this.cdr.detectChanges();
        }
      });
  }

  onImageSelected(
    event: Event
  ): void {

    const input =
      event.target as HTMLInputElement;

    const file =
      input.files?.[0];

    if (!file) {
      return;
    }

    this.processSelectedImage(
      file
    );

    input.value = '';
  }

  onDragOver(
    event: DragEvent
  ): void {

    event.preventDefault();
  }

  onImageDropped(
    event: DragEvent
  ): void {

    event.preventDefault();

    const file =
      event.dataTransfer
        ?.files?.[0];

    if (!file) {
      return;
    }

    this.processSelectedImage(
      file
    );
  }

  private processSelectedImage(
    file: File
  ): void {

    this.imageErrorMessage = '';
    this.submittedSuccessfully = false;

    const allowedTypes = [
      'image/png',
      'image/jpeg'
    ];

    if (
      !allowedTypes.includes(
        file.type
      )
    ) {

      this.clearSelectedImage();

      this.imageErrorMessage =
        'Only PNG and JPG images are allowed.';

      this.cdr.detectChanges();

      return;
    }

    const maximumFileSize =
      5 * 1024 * 1024;

    if (
      file.size >
      maximumFileSize
    ) {

      this.clearSelectedImage();

      this.imageErrorMessage =
        'The selected image must be smaller than 5MB.';

      this.cdr.detectChanges();

      return;
    }

    this.selectedImage = file;

    const reader =
      new FileReader();

    reader.onload = () => {

      this.imagePreview =
        reader.result as string;

      this.cdr.detectChanges();
    };

    reader.onerror = () => {

      this.clearSelectedImage();

      this.imageErrorMessage =
        'Unable to read the selected image.';

      this.cdr.detectChanges();
    };

    reader.readAsDataURL(file);
  }

  removeImage(
    event: Event
  ): void {

    event.stopPropagation();

    this.clearSelectedImage();

    this.imageErrorMessage = '';

    this.cdr.detectChanges();
  }

  private clearSelectedImage():
    void {

    this.selectedImage = null;
    this.imagePreview = null;
  }

  submit(
    reportForm: NgForm
  ): void {

    this.submittedAttempt = true;
    this.submittedSuccessfully = false;
    this.errorMessage = '';

    if (!this.loggedInUser) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'report-lost'
          }
        }
      );

      return;
    }

    if (
      reportForm.invalid
      ||
      !this.form.categoryId
      ||
      !this.descriptionIsLongEnough
    ) {

      this.markFormControlsAsTouched(
        reportForm
      );

      if (
        !this.descriptionIsLongEnough
      ) {

        const descriptionControl =
          reportForm.controls[
            'description'
          ];

        if (descriptionControl) {

          descriptionControl.setErrors({
            ...descriptionControl.errors,
            minlength: true
          });
        }
      }

      this.scrollToFirstInvalidField();

      this.cdr.detectChanges();

      return;
    }

    if (this.imageErrorMessage) {
      this.scrollToPageTop();
      return;
    }

    this.isSubmitting = true;

    this.uploadImage()
      .pipe(
        switchMap(imageUrl => {

          const requestDTO:
            LostItemRequestDTO = {

            itemName:
              this.form.name.trim(),

            description:
              this.form.description.trim(),

            lostDate:
              this.form.date,

            lostLocation:
              this.form.location.trim(),

            userId:
              this.loggedInUser!.userId,

            categoryId:
              Number(
                this.form.categoryId
              ),

            imageUrl:
              imageUrl || null
          };

          return this.http.post(
            `${this.backendUrl}/api/lost-items`,
            requestDTO
          );
        }),

        finalize(() => {

          this.isSubmitting = false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {

          this.submittedSuccessfully =
            true;

          this.resetForm(
            reportForm
          );

          this.showSuccessModal = true;

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Failed to submit lost item:',
            error
          );

          const backendMessage =
            this.authService
              .getBackendErrorMessage(error);

          const accountRestricted =
            this.authService
              .isSuspendedAccountError(error) ||
            this.authService
              .isInactiveAccountError(error);

          this.errorMessage =
            backendMessage ||
            this.getSubmitErrorMessage(error);

          this.cdr.detectChanges();

          this.scrollToPageTop();

          if (accountRestricted) {

            setTimeout(() => {

              this.authService.logout();

              this.router.navigate(
                ['/login'],
                {
                  queryParams: {
                    reason:
                      'account-restricted',

                    message:
                      this.errorMessage
                  }
                }
              );

            }, 2500);
          }
        }
      });
  }

  private uploadImage():
    Observable<string | null> {

    if (!this.selectedImage) {
      return of(null);
    }

    const formData =
      new FormData();

    formData.append(
      'image',
      this.selectedImage
    );

    return this.http
      .post(
        `${this.backendUrl}/api/lost-items/upload-image`,
        formData,
        {
          responseType: 'text'
        }
      )
      .pipe(
        map(responseText =>
          this.extractImageUrl(
            responseText
          )
        )
      );
  }

  private extractImageUrl(
    responseText: string
  ): string {

    const trimmedResponse =
      responseText.trim();

    if (!trimmedResponse) {

      throw new Error(
        'The image upload endpoint returned an empty response.'
      );
    }

    try {

      const parsed =
        JSON.parse(
          trimmedResponse
        );

      if (
        typeof parsed === 'string'
      ) {
        return parsed;
      }

      if (parsed.imageUrl) {
        return parsed.imageUrl;
      }

      if (parsed.url) {
        return parsed.url;
      }

      if (parsed.path) {
        return parsed.path;
      }

    } catch {
      // The endpoint may return plain text.
    }

    return trimmedResponse;
  }

  private markFormControlsAsTouched(
    reportForm: NgForm
  ): void {

    Object.values(
      reportForm.controls
    ).forEach(control => {

      control.markAsTouched();
    });
  }

  private scrollToFirstInvalidField():
    void {

    setTimeout(() => {

      document
        .querySelector(
          '.input-invalid'
        )
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
    });
  }

  private scrollToPageTop(): void {

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  private resetForm(
    reportForm: NgForm
  ): void {

    this.clearSelectedImage();

    this.imageErrorMessage = '';
    this.errorMessage = '';
    this.submittedAttempt = false;

    reportForm.resetForm({
      name: '',
      categoryId: '',
      description: '',
      date: '',
      time: '',
      location: ''
    });

    this.form = {
      name: '',
      categoryId: '',
      description: '',
      date: '',
      time: '',
      location: ''
    };

    this.cdr.detectChanges();
  }

  closeSuccessModal(): void {

    this.showSuccessModal = false;
  }

  reportAnotherItem(): void {

    this.showSuccessModal = false;

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  viewLostItems(): void {

    this.showSuccessModal = false;

    this.router.navigate(
      ['/lost-items']
    );
  }

  private getSubmitErrorMessage(
    error: any
  ): string {

    if (error?.status === 0) {

      return 'Unable to connect to the backend. Please check whether Spring Boot is running.';
    }

    if (error?.status === 400) {

      if (error?.error?.message) {
        return error.error.message;
      }

      if (
        typeof error?.error?.error ===
        'string'
      ) {
        return error.error.error;
      }

      if (
        typeof error?.error ===
        'string'
      ) {

        try {

          const parsedError =
            JSON.parse(
              error.error
            );

          if (parsedError.message) {
            return parsedError.message;
          }

          if (parsedError.error) {
            return parsedError.error;
          }

        } catch {
          return error.error;
        }
      }

      return 'Please check the report information and ensure the description is valid.';
    }

    if (error?.status === 401) {

      return 'Your login session has expired. Please log in again.';
    }

    if (error?.status === 404) {

      return 'The report submission endpoint was not found.';
    }

    if (error?.status === 413) {

      return 'The selected image is too large.';
    }

    if (error?.error?.message) {

      return error.error.message;
    }

    if (
      typeof error?.error?.error ===
      'string'
    ) {

      return error.error.error;
    }

    if (
      typeof error?.error ===
      'string'
    ) {

      return error.error;
    }

    return 'Unable to submit the report. Please try again.';
  }
}

import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormsModule,
  NgForm
} from '@angular/forms';

import { HttpClient } from '@angular/common/http';

import {
  Router,
  RouterLink,
  ActivatedRoute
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

interface FoundItemRequestDTO {
  itemName: string;
  description: string;
  foundDate: string;
  foundTime: string | null;
  foundLocation: string;
  storageLocation: string | null;
  userId: number;
  categoryId: number;
  imageUrl: string | null;
  lostItemId: number | null;
}

@Component({
  selector: 'app-report-found',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './report-found.html',
  styleUrl: './report-found.css'
})
export class ReportFoundComponent implements OnInit {

  categories: Category[] = [];

  loggedInUser: LoggedInUser | null = null;

  lostItemId: number | null = null;

  submittedAttempt = false;
  isLoadingCategories = true;
  isSubmitting = false;

  categoryErrorMessage = '';
  errorMessage = '';

  selectedImage: File | null = null;
  imagePreview: string | null = null;
  imageErrorMessage = '';

  showSuccessModal = false;

  today: string = (() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  })();

  form = {
    name: '',
    categoryId: '',
    description: '',
    date: '',
    time: '',
    location: '',
    storage: ''
  };

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    const queryLostItemId =
      this.route.snapshot.queryParamMap.get('lostItemId');

    if (queryLostItemId) {
      const parsedId = Number(queryLostItemId);

      if (
        Number.isInteger(parsedId) &&
        parsedId > 0
      ) {
        this.lostItemId = parsedId;
      }
    }

    if (!this.checkLoggedInUser()) {
      return;
    }

    this.loadCategories();
  }

  private checkLoggedInUser(): boolean {

    const savedUser =
      localStorage.getItem('loggedInUser') ??
      sessionStorage.getItem('loggedInUser');

    if (!savedUser) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'report-found'
          }
        }
      );

      return false;
    }

    try {

      const parsedUser =
        JSON.parse(savedUser) as LoggedInUser;

      if (!parsedUser.userId) {
        throw new Error(
          'Stored user does not contain a userId.'
        );
      }

      this.loggedInUser = parsedUser;

      return true;

    } catch (error) {

      console.error(
        'Invalid logged-in user data:',
        error
      );

      localStorage.removeItem('loggedInUser');
      sessionStorage.removeItem('loggedInUser');

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'report-found'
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

          this.isLoadingCategories = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {

          console.log(
            'Categories received:',
            response
          );

          this.categories =
            Array.isArray(response)
              ? response
              : [];

          this.cdr.detectChanges();
        },

        error: (error) => {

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

  onImageSelected(event: Event): void {

    const input =
      event.target as HTMLInputElement;

    const file =
      input.files?.[0];

    if (!file) {
      return;
    }

    this.processSelectedImage(file);

    input.value = '';
  }

  onDragOver(event: DragEvent): void {

    event.preventDefault();
  }

  onImageDropped(event: DragEvent): void {

    event.preventDefault();

    const file =
      event.dataTransfer?.files?.[0];

    if (!file) {
      return;
    }

    this.processSelectedImage(file);
  }

  private processSelectedImage(
    file: File
  ): void {

    this.imageErrorMessage = '';

    const allowedTypes = [
      'image/png',
      'image/jpeg'
    ];

    if (!allowedTypes.includes(file.type)) {

      this.clearSelectedImage();

      this.imageErrorMessage =
        'Only PNG and JPG images are allowed.';

      this.cdr.detectChanges();
      return;
    }

    const maximumFileSize =
      5 * 1024 * 1024;

    if (file.size > maximumFileSize) {

      this.clearSelectedImage();

      this.imageErrorMessage =
        'The selected image must be smaller than 5MB.';

      this.cdr.detectChanges();
      return;
    }

    this.selectedImage = file;

    const reader = new FileReader();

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

  removeImage(event: Event): void {

    event.stopPropagation();

    this.clearSelectedImage();
    this.imageErrorMessage = '';

    this.cdr.detectChanges();
  }

  private clearSelectedImage(): void {

    this.selectedImage = null;
    this.imagePreview = null;
  }

  submit(reportForm: NgForm): void {

    this.submittedAttempt = true;
    this.errorMessage = '';

    if (!this.loggedInUser) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'report-found'
          }
        }
      );

      return;
    }

    if (
      this.form.date &&
      this.form.date > this.today
    ) {
      this.errorMessage =
        'Found date cannot be in the future. Please select today or an earlier date.';

      this.scrollToPageTop();
      return;
    }

    if (
      reportForm.invalid ||
      !this.form.categoryId
    ) {

      Object.values(
        reportForm.controls
      ).forEach(control => {
        control.markAsTouched();
      });

      this.scrollToFirstInvalidField();

      return;
    }

    if (this.imageErrorMessage) {
      this.scrollToPageTop();
      return;
    }

    this.isSubmitting = true;

    this.uploadImage()
      .pipe(
        switchMap((imageUrl) => {

          const requestDTO:
            FoundItemRequestDTO = {

            itemName:
              this.form.name.trim(),

            description:
              this.form.description.trim(),

            foundDate:
              this.form.date,

            foundTime:
              this.form.time || null,

            foundLocation:
              this.form.location.trim(),

            storageLocation:
              this.form.storage.trim() || null,

            userId:
              this.loggedInUser!.userId,

            categoryId:
              Number(this.form.categoryId),

            imageUrl:
              imageUrl || null,

            lostItemId:
              this.lostItemId
          };

          console.log(
            'Found item DTO:',
            requestDTO
          );

          return this.http.post(
            `${this.backendUrl}/api/found-items`,
            requestDTO
          );
        }),

        finalize(() => {

          this.isSubmitting = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {

          console.log(
            'Found item saved successfully:',
            response
          );

          this.resetForm(reportForm);

          this.showSuccessModal = true;

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to submit found item:',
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
        `${this.backendUrl}/api/found-items/upload-image`,
        formData,
        {
          responseType: 'text'
        }
      )
      .pipe(
        map(responseText =>
          this.extractImageUrl(responseText)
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
        JSON.parse(trimmedResponse);

      if (typeof parsed === 'string') {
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
      // Plain-text response
    }

    return trimmedResponse;
  }

  private scrollToFirstInvalidField(): void {

    setTimeout(() => {

      document
        .querySelector('.input-invalid')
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
      location: '',
      storage: ''
    });

    this.form = {
      name: '',
      categoryId: '',
      description: '',
      date: '',
      time: '',
      location: '',
      storage: ''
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

  viewFoundItems(): void {

    this.showSuccessModal = false;

    this.router.navigate(
      ['/found-items']
    );
  }

  private getSubmitErrorMessage(
    error: any
  ): string {

    if (error?.status === 0) {
      return 'Unable to connect to the backend. Please check whether Spring Boot is running.';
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

    if (typeof error?.error === 'string') {

      try {

        const parsedError =
          JSON.parse(error.error);

        if (parsedError?.message) {
          return parsedError.message;
        }

        if (parsedError?.error) {
          return parsedError.error;
        }

      } catch {
        return error.error;
      }
    }

    return 'Unable to submit the report. Please try again.';
  }
}

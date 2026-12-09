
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
  HttpClient
} from '@angular/common/http';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize,
  forkJoin
} from 'rxjs';

import {
  AuthService
} from '../../services/auth';

interface Category {
  categoryId: number;
  categoryName: string;
}

@Component({
  selector: 'app-edit-report',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './edit-report.html',
  styleUrl: './edit-report.css'
})
export class EditReportComponent
  implements OnInit {

  reportType: 'lost' | 'found' = 'lost';

  reportId = 0;

  categories: Category[] = [];

  form = {
    itemName: '',
    description: '',
    itemDate: '',
    location: '',
    storageLocation: '',
    categoryId: '',
    status: '',
    imageUrl: null as string | null
  };

  isLoading = true;
  isSaving = false;

  submittedAttempt = false;

  errorMessage = '';
  successMessage = '';

  private originalFormSnapshot: string | null = null;

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    if (!this.authService.isLoggedIn()) {

      this.router.navigate(
        ['/login'],
        {
          queryParams: {
            reason: 'my-reports'
          }
        }
      );

      return;
    }

    const type =
      this.route.snapshot
        .paramMap
        .get('type');

    const id =
      Number(
        this.route.snapshot
          .paramMap
          .get('id')
      );

    if (
      (
        type !== 'lost' &&
        type !== 'found'
      ) ||
      !id
    ) {

      this.errorMessage =
        'Invalid report information.';

      this.isLoading = false;

      return;
    }

    this.reportType = type;
    this.reportId = id;

    this.loadReport();
  }

  private getComparableForm(): object {

    return {

      itemName:
        this.form.itemName.trim(),

      description:
        this.form.description.trim(),

      itemDate:
        this.form.itemDate,

      location:
        this.form.location.trim(),

      storageLocation:
        this.form.storageLocation.trim(),

      categoryId:
        this.form.categoryId,

      status:
        this.form.status,

      imageUrl:
        this.form.imageUrl
    };
  }

  loadReport(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.originalFormSnapshot = null;

    const itemEndpoint =
      this.reportType === 'lost'
        ? `${this.backendUrl}/api/lost-items/${this.reportId}`
        : `${this.backendUrl}/api/found-items/${this.reportId}`;

    forkJoin({

      item:
        this.http.get<any>(
          itemEndpoint
        ),

      categories:
        this.http.get<Category[]>(
          `${this.backendUrl}/api/categories`
        )

    })
      .pipe(
        finalize(() => {

          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: ({
          item,
          categories
        }) => {

          const currentUserId =
            Number(
              this.authService.getUserId()
            );

          const reportUserId =
            Number(
              item.userId ??
              item.user?.userId
            );

          if (
            !Number.isInteger(currentUserId) ||
            currentUserId <= 0 ||
            !Number.isInteger(reportUserId) ||
            reportUserId <= 0 ||
            currentUserId !== reportUserId
          ) {

            this.errorMessage =
              'You cannot edit another user’s report.';

            return;
          }

          const status =
            item.status
              ?.trim()
              .toLowerCase();

          const canEdit =
            this.reportType === 'lost'
              ? status === 'lost'
              : status === 'available';

          if (!canEdit) {

            this.errorMessage =
              'This report can no longer be edited because its recovery process has already started.';

            return;
          }

          this.categories =
            Array.isArray(categories)
              ? categories
              : [];

          this.form = {

            itemName:
              item.itemName || '',

            description:
              item.description || '',

            itemDate:
              this.reportType === 'lost'
                ? item.lostDate || ''
                : item.foundDate || '',

            location:
              this.reportType === 'lost'
                ? item.lostLocation || ''
                : item.foundLocation || '',

            storageLocation:
              item.storageLocation || '',

            categoryId:
              String(
                item.category?.categoryId ||
                item.categoryId ||
                ''
              ),

            status:
              item.status || '',

            imageUrl:
              item.imageUrl || null
          };

          // Store the original form values.
          // These values are used to detect changes.

          this.originalFormSnapshot =
            JSON.stringify(
              this.getComparableForm()
            );

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load report:',
            error
          );

          this.errorMessage =
            error?.status === 0
              ? 'Unable to connect to the backend.'
              : 'Unable to load this report.';

          this.cdr.detectChanges();
        }
      });
  }

  submit(
    editForm: NgForm
  ): void {

    this.submittedAttempt = true;

    this.errorMessage = '';
    this.successMessage = '';

    if (editForm.invalid) {

      editForm.control
        .markAllAsTouched();

      return;
    }

    // Check whether any information has changed.

    const currentFormSnapshot =
      JSON.stringify(
        this.getComparableForm()
      );

    if (
      this.originalFormSnapshot !== null &&
      currentFormSnapshot ===
        this.originalFormSnapshot
    ) {

      this.errorMessage =
        'No changes were made to this report.';

      return;
    }

    const currentUserId =
      Number(
        this.authService.getUserId()
      );

    if (
      !Number.isInteger(currentUserId) ||
      currentUserId <= 0
    ) {

      this.errorMessage =
        'Unable to identify the logged-in user.';

      return;
    }

    const commonData = {

      itemName:
        this.form.itemName.trim(),

      description:
        this.form.description.trim(),

      imageUrl:
        this.form.imageUrl,

      status:
        this.form.status,

      user: {
        userId:
          currentUserId
      },

      category: {
        categoryId:
          Number(
            this.form.categoryId
          )
      }
    };

    const requestBody =
      this.reportType === 'lost'
        ? {

            ...commonData,

            lostDate:
              this.form.itemDate,

            lostLocation:
              this.form.location.trim()
          }
        : {

            ...commonData,

            foundDate:
              this.form.itemDate,

            foundLocation:
              this.form.location.trim(),

            storageLocation:
              this.form.storageLocation.trim()
          };

    const endpoint =
      this.reportType === 'lost'
        ? `${this.backendUrl}/api/lost-items/${this.reportId}`
        : `${this.backendUrl}/api/found-items/${this.reportId}`;

    this.isSaving = true;

    this.http
      .put(
        endpoint,
        requestBody
      )
      .pipe(
        finalize(() => {

          this.isSaving = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: () => {

          this.successMessage =
            'Report updated successfully.';

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

          setTimeout(() => {

            this.router.navigate([
              '/my-reports'
            ]);

          }, 1000);
        },

        error: (error) => {

          console.error(
            'Failed to update report:',
            error
          );

          if (error?.status === 0) {

            this.errorMessage =
              'Unable to connect to the backend.';

          } else if (
            error?.error?.message
          ) {

            this.errorMessage =
              error.error.message;

          } else {

            this.errorMessage =
              'Unable to update this report.';
          }

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

          this.cdr.detectChanges();
        }
      });
  }
}

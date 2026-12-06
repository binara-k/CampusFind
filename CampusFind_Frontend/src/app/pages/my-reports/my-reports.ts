import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  HttpClient
} from '@angular/common/http';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize,
  forkJoin,
  of
} from 'rxjs';

import {
  catchError,
  map,
  switchMap
} from 'rxjs/operators';

import {
  AuthService
} from '../../services/auth';

interface Category {
  categoryId: number;
  categoryName: string;
}

interface ReportUser {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string | null;
  role: string;
}

interface LostItemResponse {
  lostItemId: number;
  itemName: string;
  description: string;
  lostDate: string;
  lostLocation: string;
  reportDate: string;
  status: string;
  imageUrl: string | null;
  user: ReportUser;
  category: Category;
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
  finderName: string | null;
  categoryName: string | null;
}

interface FinderClaimResponse {
  claimId: number;
  claimDate: string;
  proofDescription: string;
  status: string;
  claimantName: string | null;
  claimantEmail: string | null;
  claimantPhone: string | null;
  finderConfirmed: boolean;
  claimantConfirmed: boolean;
  finderConfirmedAt: string | null;
  claimantConfirmedAt: string | null;
  user?: ReportUser;
  foundItem?: FoundItemResponse;
}

interface UserReport {
  id: number;
  type: 'lost' | 'found';
  itemName: string;
  description: string;
  itemDate: string;
  location: string;
  reportDate: string;
  status: string;
  imageUrl: string | null;
  categoryName: string;
  storageLocation: string | null;
  claims: FinderClaimResponse[];
}

@Component({
  selector: 'app-my-reports',
  standalone: true,

  imports: [
    CommonModule,
    RouterLink
  ],

  templateUrl: './my-reports.html',
  styleUrl: './my-reports.css'
})
export class MyReportsComponent
  implements OnInit, OnDestroy {

  reports: UserReport[] = [];

  selectedFilter:
    'all' |
    'lost' |
    'found' = 'all';

  isLoading = true;
  isDeleting = false;
  isConfirmingHandover = false;

  deletingReportKey = '';

  errorMessage = '';
  successMessage = '';

  showDeleteModal = false;
  showClaimsModal = false;
  showHandoverModal = false;

  reportToDelete:
    UserReport | null = null;

  selectedFoundReport:
    UserReport | null = null;

  selectedClaim:
    FinderClaimResponse | null = null;

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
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
            reason: 'my-reports'
          }
        }
      );

      return;
    }

    this.loadMyReports();
  }

  ngOnDestroy(): void {

    document.body.style.overflow = '';
  }

  loadMyReports(): void {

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

    forkJoin({
      lostItems:
        this.http.get<LostItemResponse[]>(
          `${this.backendUrl}/api/lost-items`
        ),

      foundItems:
        this.http.get<FoundItemResponse[]>(
          `${this.backendUrl}/api/found-items/user/${userId}`
        )
    })
      .pipe(
        switchMap(({
          lostItems,
          foundItems
        }) => {

          const userLostItems =
            (lostItems || [])
              .filter(
                item =>
                  item.user?.userId ===
                  userId
              )
              .map(
                item =>
                  this.mapLostItem(item)
              );

          const userFoundItems =
            foundItems || [];

          if (
            userFoundItems.length === 0
          ) {

            return of({
              lostReports:
                userLostItems,

              foundReports:
                [] as UserReport[]
            });
          }

          const foundReportRequests =
            userFoundItems.map(
              item =>
                this.http
                  .get<FinderClaimResponse[]>(
                    `${this.backendUrl}/api/claims/found-item/${item.foundItemId}`
                  )
                  .pipe(
                    map(
                      claims =>
                        this.mapFoundItem(
                          item,
                          claims || []
                        )
                    ),

                    catchError(
                      error => {

                        console.error(
                          `Unable to load claims for found item ${item.foundItemId}:`,
                          error
                        );

                        return of(
                          this.mapFoundItem(
                            item,
                            []
                          )
                        );
                      }
                    )
                  )
            );

          return forkJoin(
            foundReportRequests
          ).pipe(
            map(
              foundReports => ({
                lostReports:
                  userLostItems,

                foundReports
              })
            )
          );
        }),

        finalize(() => {

          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: ({
          lostReports,
          foundReports
        }) => {

          this.reports = [
            ...lostReports,
            ...foundReports
          ].sort(
            (first, second) =>
              new Date(
                second.reportDate
              ).getTime()
              -
              new Date(
                first.reportDate
              ).getTime()
          );

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Failed to load reports:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to load your reports. Please try again.'
            );

          this.cdr.detectChanges();
        }
      });
  }

  get filteredReports():
    UserReport[] {

    if (
      this.selectedFilter ===
      'all'
    ) {
      return this.reports;
    }

    return this.reports.filter(
      report =>
        report.type ===
        this.selectedFilter
    );
  }

  get lostReportCount(): number {

    return this.reports.filter(
      report =>
        report.type === 'lost'
    ).length;
  }

  get foundReportCount(): number {

    return this.reports.filter(
      report =>
        report.type === 'found'
    ).length;
  }

  get totalClaimCount(): number {

    return this.reports
      .filter(
        report =>
          report.type === 'found'
      )
      .reduce(
        (
          total,
          report
        ) =>
          total +
          report.claims.length,
        0
      );
  }

  get pendingHandoverCount():
    number {

    return this.reports
      .filter(
        report =>
          report.type === 'found'
      )
      .flatMap(
        report =>
          report.claims
      )
      .filter(
        claim =>
          claim.status
            ?.toLowerCase()
          === 'approved'
          &&
          !claim.finderConfirmed
      )
      .length;
  }

  setFilter(
    filter:
      'all' |
      'lost' |
      'found'
  ): void {

    this.selectedFilter = filter;
  }

  canModify(
    report: UserReport
  ): boolean {

    const status =
      report.status
        ?.trim()
        .toLowerCase();

    if (
      report.type === 'lost'
    ) {
      return status === 'lost';
    }

    return (
      status === 'available'
      &&
      report.claims.length === 0
    );
  }

  getClaimCount(
    report: UserReport
  ): number {

    return report.claims.length;
  }

  getPendingClaimCount(
    report: UserReport
  ): number {

    return report.claims.filter(
      claim =>
        claim.status
          ?.toLowerCase()
        === 'pending'
    ).length;
  }

  getApprovedClaim(
    report: UserReport
  ): FinderClaimResponse | null {

    return report.claims.find(
      claim => {

        const status =
          claim.status
            ?.trim()
            .toLowerCase();

        return (
          status === 'approved'
          ||
          status ===
            'awaiting claimant confirmation'
          ||
          status === 'returned'
        );
      }
    ) ?? null;
  }

  hasApprovedClaim(
    report: UserReport
  ): boolean {

    return (
      this.getApprovedClaim(report)
      !== null
    );
  }

  canConfirmHandover(
    claim: FinderClaimResponse
  ): boolean {

    return (
      claim.status
        ?.trim()
        .toLowerCase()
      === 'approved'
      &&
      !claim.finderConfirmed
    );
  }

  openClaimsModal(
    report: UserReport
  ): void {

    if (
      report.type !== 'found'
    ) {
      return;
    }

    this.selectedFoundReport =
      report;

    this.showClaimsModal = true;

    this.errorMessage = '';

    document.body.style.overflow =
      'hidden';
  }

  closeClaimsModal(): void {

    if (this.isConfirmingHandover) {
      return;
    }

    this.showClaimsModal = false;
    this.selectedFoundReport = null;

    document.body.style.overflow =
      '';
  }

  openHandoverModal(
    claim: FinderClaimResponse
  ): void {

    if (
      !this.canConfirmHandover(claim)
    ) {
      return;
    }

    this.selectedClaim = claim;

    this.showClaimsModal = false;
    this.showHandoverModal = true;

    document.body.style.overflow =
      'hidden';
  }

  closeHandoverModal(): void {

    if (this.isConfirmingHandover) {
      return;
    }

    this.showHandoverModal = false;
    this.selectedClaim = null;

    document.body.style.overflow =
      '';
  }

  confirmHandover(): void {

    const userId =
      this.authService.getUserId();

    if (
      !userId
      ||
      !this.selectedClaim
      ||
      this.isConfirmingHandover
    ) {
      return;
    }

    const claimId =
      this.selectedClaim.claimId;

    this.isConfirmingHandover = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http
      .put<FinderClaimResponse>(
        `${this.backendUrl}/api/claims/${claimId}/finder-confirm`,
        {},
        {
          params: {
            userId:
              userId.toString()
          }
        }
      )
      .pipe(
        finalize(() => {

          this.isConfirmingHandover =
            false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: updatedClaim => {

          this.updateClaimInReports(
            updatedClaim
          );

          this.showHandoverModal =
            false;

          this.selectedClaim = null;

          document.body.style.overflow =
            '';

          this.successMessage =
            'Handover confirmed successfully. The claimant has been notified to confirm receipt.';

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

          this.cdr.detectChanges();
        },

        error: error => {

          this.showHandoverModal =
            false;

          this.selectedClaim = null;

          document.body.style.overflow =
            '';

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to confirm the item handover.'
            );

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

          this.cdr.detectChanges();
        }
      });
  }

  openDeleteModal(
    report: UserReport
  ): void {

    if (!this.canModify(report)) {

      this.errorMessage =
        'This report cannot be deleted because its recovery process has already started.';

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });

      return;
    }

    this.reportToDelete = report;
    this.showDeleteModal = true;

    document.body.style.overflow =
      'hidden';
  }

  closeDeleteModal(): void {

    if (this.isDeleting) {
      return;
    }

    this.showDeleteModal = false;
    this.reportToDelete = null;

    document.body.style.overflow =
      '';
  }

  confirmDelete(): void {

    if (
      !this.reportToDelete
      ||
      this.isDeleting
    ) {
      return;
    }

    const report =
      this.reportToDelete;

    const endpoint =
      report.type === 'lost'
        ? `${this.backendUrl}/api/lost-items/${report.id}`
        : `${this.backendUrl}/api/found-items/${report.id}`;

    this.isDeleting = true;

    this.deletingReportKey =
      `${report.type}-${report.id}`;

    this.errorMessage = '';
    this.successMessage = '';

    this.http
      .delete(
        endpoint,
        {
          responseType: 'text'
        }
      )
      .pipe(
        finalize(() => {

          this.isDeleting = false;
          this.deletingReportKey = '';

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {

          this.reports =
            this.reports.filter(
              currentReport =>
                !(
                  currentReport.id ===
                    report.id
                  &&
                  currentReport.type ===
                    report.type
                )
            );

          this.closeModalAfterRequest();

          this.successMessage =
            'Report deleted successfully.';

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Failed to delete report:',
            error
          );

          this.closeModalAfterRequest();

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to delete this report.'
            );

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

          this.cdr.detectChanges();
        }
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
      imageUrl.startsWith('http://')
      ||
      imageUrl.startsWith('https://')
      ||
      imageUrl.startsWith('data:')
    ) {
      return imageUrl;
    }

    if (imageUrl.startsWith('/')) {
      return `${this.backendUrl}${imageUrl}`;
    }

    return `${this.backendUrl}/${imageUrl}`;
  }

  handleImageError(
    event: Event
  ): void {

    const image =
      event.target as HTMLImageElement;

    image.style.display = 'none';

    const placeholder =
      image.parentElement
        ?.querySelector(
          '.report-placeholder'
        ) as HTMLElement | null;

    placeholder?.classList.remove(
      'placeholder-hidden'
    );
  }

  isDeletingReport(
    report: UserReport
  ): boolean {

    return (
      this.deletingReportKey ===
      `${report.type}-${report.id}`
    );
  }

  getClaimantName(
    claim: FinderClaimResponse
  ): string {

    if (
      claim.claimantName
      &&
      claim.claimantName.trim()
    ) {
      return claim.claimantName.trim();
    }

    if (claim.user) {

      return (
        `${claim.user.firstName ?? ''} ${claim.user.lastName ?? ''}`
      ).trim() || 'Claimant';
    }

    return 'Claimant';
  }

  getClaimantEmail(
    claim: FinderClaimResponse
  ): string {

    return (
      claim.claimantEmail
      ||
      claim.user?.email
      ||
      'Not provided'
    );
  }

  getClaimantPhone(
    claim: FinderClaimResponse
  ): string {

    return (
      claim.claimantPhone
      ||
      claim.user?.phoneNumber
      ||
      'Not provided'
    );
  }

  private updateClaimInReports(
    updatedClaim:
      FinderClaimResponse
  ): void {

    this.reports =
      this.reports.map(
        report => {

          if (
            report.type !== 'found'
          ) {
            return report;
          }

          const claimExists =
            report.claims.some(
              claim =>
                claim.claimId ===
                updatedClaim.claimId
            );

          if (!claimExists) {
            return report;
          }

          return {
            ...report,

            claims:
              report.claims.map(
                claim =>
                  claim.claimId ===
                  updatedClaim.claimId
                    ? {
                        ...claim,
                        ...updatedClaim
                      }
                    : claim
              )
          };
        }
      );

    if (
      this.selectedFoundReport
    ) {

      this.selectedFoundReport =
        this.reports.find(
          report =>
            report.type === 'found'
            &&
            report.id ===
              this.selectedFoundReport?.id
        ) ?? null;
    }
  }

  private closeModalAfterRequest():
    void {

    this.showDeleteModal = false;
    this.reportToDelete = null;

    document.body.style.overflow =
      '';
  }

  private mapLostItem(
    item: LostItemResponse
  ): UserReport {

    return {
      id:
        item.lostItemId,

      type:
        'lost',

      itemName:
        item.itemName,

      description:
        item.description,

      itemDate:
        item.lostDate,

      location:
        item.lostLocation,

      reportDate:
        item.reportDate,

      status:
        item.status,

      imageUrl:
        item.imageUrl,

      categoryName:
        item.category
          ?.categoryName
        ||
        'Other',

      storageLocation:
        null,

      claims:
        []
    };
  }

  private mapFoundItem(
    item: FoundItemResponse,
    claims:
      FinderClaimResponse[]
  ): UserReport {

    return {
      id:
        item.foundItemId,

      type:
        'found',

      itemName:
        item.itemName,

      description:
        item.description,

      itemDate:
        item.foundDate,

      location:
        item.foundLocation,

      reportDate:
        item.reportDate,

      status:
        item.status,

      imageUrl:
        item.imageUrl,

      categoryName:
        item.categoryName
          ?.trim()
        ||
        'Other',

      storageLocation:
        item.storageLocation,

      claims:
        [...claims].sort(
          (
            first,
            second
          ) =>
            new Date(
              second.claimDate
            ).getTime()
            -
            new Date(
              first.claimDate
            ).getTime()
        )
    };
  }

  private getErrorMessage(
    error: any,
    fallback: string
  ): string {

    if (error?.status === 0) {

      return 'Unable to connect to the backend. Please check whether Spring Boot is running.';
    }

    return (
      error?.error?.message
      ||
      fallback
    );
  }
}
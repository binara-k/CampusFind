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
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  AuthService
} from '../../services/auth';

import {
  Claim,
  DataService,
  HandoverDetails
} from '../../services/data.service';

type ClaimFilter =
  | 'all'
  | 'pending'
  | 'approved'
  | 'awaiting'
  | 'returned'
  | 'rejected';

@Component({
  selector: 'app-my-claims',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './my-claims.html',
  styleUrl: './my-claims.css'
})
export class MyClaimsComponent
  implements OnInit, OnDestroy {

  claims: Claim[] = [];

  selectedFilter: ClaimFilter = 'all';

  selectedClaim: Claim | null = null;

  handoverDetails:
    HandoverDetails | null = null;

  claimToDelete:
    Claim | null = null;

  claimToConfirm:
    Claim | null = null;

  isLoading = true;
  isDeleting = false;
  isLoadingDetails = false;
  isConfirmingReceipt = false;

  showDeleteModal = false;
  showHandoverModal = false;
  showConfirmationModal = false;

  errorMessage = '';
  successMessage = '';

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
            reason: 'my-claims'
          }
        }
      );

      return;
    }

    this.loadMyClaims();
  }

  ngOnDestroy(): void {

    document.body.style.overflow = '';
  }

  loadMyClaims(): void {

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
      .getClaimsByUser(userId)
      .pipe(
        finalize(() => {

          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: claims => {

          this.claims =
            [...(claims ?? [])]
              .sort(
                (first, second) =>
                  new Date(
                    second.claimDate
                  ).getTime()
                  -
                  new Date(
                    first.claimDate
                  ).getTime()
              );
        },

        error: error => {

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to load your claims.'
            );
        }
      });
  }

  get filteredClaims(): Claim[] {

    if (this.selectedFilter === 'all') {
      return this.claims;
    }

    if (this.selectedFilter === 'awaiting') {

      return this.claims.filter(
        claim =>
          this.normalizeStatus(
            claim.status
          ) ===
          'awaiting claimant confirmation'
      );
    }

    return this.claims.filter(
      claim =>
        this.normalizeStatus(
          claim.status
        ) === this.selectedFilter
    );
  }

  get pendingCount(): number {

    return this.countStatus('Pending');
  }

  get approvedCount(): number {

    return this.countStatus('Approved');
  }

  get awaitingCount(): number {

    return this.countStatus(
      'Awaiting Claimant Confirmation'
    );
  }

  get returnedCount(): number {

    return this.countStatus('Returned');
  }

  get rejectedCount(): number {

    return this.countStatus('Rejected');
  }

  setFilter(filter: ClaimFilter): void {

    this.selectedFilter = filter;
  }

  canWithdraw(claim: Claim): boolean {

    return this.hasStatus(
      claim,
      'Pending'
    );
  }

  canViewHandoverDetails(
    claim: Claim
  ): boolean {

    return (
      this.hasStatus(
        claim,
        'Approved'
      )
      ||
      this.hasStatus(
        claim,
        'Awaiting Claimant Confirmation'
      )
      ||
      this.hasStatus(
        claim,
        'Returned'
      )
    );
  }

  canConfirmReceipt(
    claim: Claim
  ): boolean {

    return (
      this.hasStatus(
        claim,
        'Awaiting Claimant Confirmation'
      )
      &&
      claim.finderConfirmed === true
      &&
      claim.claimantConfirmed !== true
    );
  }

  openDeleteModal(
    claim: Claim
  ): void {

    if (!this.canWithdraw(claim)) {
      return;
    }

    this.claimToDelete = claim;
    this.showDeleteModal = true;

    document.body.style.overflow =
      'hidden';
  }

  closeDeleteModal(): void {

    if (this.isDeleting) {
      return;
    }

    this.showDeleteModal = false;
    this.claimToDelete = null;

    this.restoreBodyScroll();
  }

  confirmDelete(): void {

    if (
      !this.claimToDelete
      ||
      this.isDeleting
    ) {
      return;
    }

    const claim =
      this.claimToDelete;

    this.isDeleting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .withdrawClaim(
        claim.claimId
      )
      .pipe(
        finalize(() => {

          this.isDeleting = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          this.claims =
            this.claims.filter(
              currentClaim =>
                currentClaim.claimId
                !== claim.claimId
            );

          this.showDeleteModal = false;
          this.claimToDelete = null;

          this.restoreBodyScroll();

          this.successMessage =
            response.message
            ||
            'Pending claim withdrawn successfully.';

          this.scrollToTop();
        },

        error: error => {

          this.showDeleteModal = false;
          this.claimToDelete = null;

          this.restoreBodyScroll();

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to withdraw this claim.'
            );

          this.scrollToTop();
        }
      });
  }

  openHandoverDetails(
    claim: Claim
  ): void {

    if (
      !this.canViewHandoverDetails(
        claim
      )
    ) {
      return;
    }

    const userId =
      this.authService.getUserId();

    if (!userId) {

      this.errorMessage =
        'Unable to identify the logged-in user.';

      return;
    }

    this.selectedClaim = claim;
    this.handoverDetails = null;
    this.showHandoverModal = true;
    this.isLoadingDetails = true;
    this.errorMessage = '';

    document.body.style.overflow =
      'hidden';

    this.dataService
      .getHandoverDetails(
        claim.claimId,
        userId
      )
      .pipe(
        finalize(() => {

          this.isLoadingDetails = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: details => {

          this.handoverDetails =
            details;
        },

        error: error => {

          this.showHandoverModal =
            false;

          this.selectedClaim = null;

          this.restoreBodyScroll();

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to load the handover details.'
            );

          this.scrollToTop();
        }
      });
  }

  closeHandoverModal(): void {

    if (this.isLoadingDetails) {
      return;
    }

    this.showHandoverModal = false;
    this.selectedClaim = null;
    this.handoverDetails = null;

    this.restoreBodyScroll();
  }

  openConfirmationModal(
    claim: Claim
  ): void {

    if (
      !this.canConfirmReceipt(
        claim
      )
    ) {
      return;
    }

    this.claimToConfirm = claim;
    this.showConfirmationModal =
      true;

    document.body.style.overflow =
      'hidden';
  }

  closeConfirmationModal(): void {

    if (this.isConfirmingReceipt) {
      return;
    }

    this.showConfirmationModal =
      false;

    this.claimToConfirm = null;

    this.restoreBodyScroll();
  }

  confirmReceipt(): void {

    if (
      !this.claimToConfirm
      ||
      this.isConfirmingReceipt
    ) {
      return;
    }

    const userId =
      this.authService.getUserId();

    if (!userId) {

      this.errorMessage =
        'Unable to identify the logged-in user.';

      return;
    }

    const claimId =
      this.claimToConfirm.claimId;

    this.isConfirmingReceipt = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.dataService
      .confirmClaimantReceipt(
        claimId,
        userId
      )
      .pipe(
        finalize(() => {

          this.isConfirmingReceipt =
            false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: updatedClaim => {

          this.replaceClaim(
            updatedClaim
          );

          this.showConfirmationModal =
            false;

          this.claimToConfirm = null;

          this.restoreBodyScroll();

          this.successMessage =
            'Receipt confirmed. The item return has been completed successfully.';

          this.scrollToTop();
        },

        error: error => {

          this.showConfirmationModal =
            false;

          this.claimToConfirm = null;

          this.restoreBodyScroll();

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to confirm receiving the item.'
            );

          this.scrollToTop();
        }
      });
  }

  getStatusClass(
    status: string
  ): string {

    const normalized =
      this.normalizeStatus(status);

    if (normalized === 'pending') {
      return 'pending-status';
    }

    if (normalized === 'approved') {
      return 'approved-status';
    }

    if (
      normalized ===
      'awaiting claimant confirmation'
    ) {
      return 'awaiting-status';
    }

    if (normalized === 'returned') {
      return 'returned-status';
    }

    if (normalized === 'rejected') {
      return 'rejected-status';
    }

    return '';
  }

  getStatusLabel(
    status: string
  ): string {

    if (
      this.normalizeStatus(status)
      ===
      'awaiting claimant confirmation'
    ) {
      return 'Confirm Receipt';
    }

    return status;
  }

  getImageUrl(
    imageUrl:
      string | null | undefined
  ): string {

    return this.dataService
      .getImageUrl(imageUrl);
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
          '.claim-placeholder'
        ) as HTMLElement | null;

    placeholder?.classList.remove(
      'placeholder-hidden'
    );
  }

  private replaceClaim(
    updatedClaim: Claim
  ): void {

    this.claims =
      this.claims.map(
        claim =>
          claim.claimId
          === updatedClaim.claimId
            ? updatedClaim
            : claim
      );
  }

  private countStatus(
    status: string
  ): number {

    return this.claims.filter(
      claim =>
        this.normalizeStatus(
          claim.status
        )
        ===
        this.normalizeStatus(status)
    ).length;
  }

  private hasStatus(
    claim: Claim,
    status: string
  ): boolean {

    return (
      this.normalizeStatus(
        claim.status
      )
      ===
      this.normalizeStatus(status)
    );
  }

  private normalizeStatus(
    status:
      string | null | undefined
  ): string {

    return (
      status ?? ''
    )
      .trim()
      .toLowerCase();
  }

  private restoreBodyScroll(): void {

    document.body.style.overflow = '';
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
      error?.error?.message
      ||
      fallback
    );
  }
}
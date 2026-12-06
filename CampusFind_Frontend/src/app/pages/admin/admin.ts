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
  FormsModule
} from '@angular/forms';

import {
  HttpClient
} from '@angular/common/http';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize,
  forkJoin
} from 'rxjs';

import {
  AuthService,
  LoggedInUser
} from '../../services/auth';

interface AppUser {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  role: string;
  registrationDate?: string;
  status?: string;
}

interface Category {
  categoryId: number;
  categoryName: string;
  description?: string;
}

interface LostItem {
  lostItemId: number;
  itemName: string;
  description: string;
  lostDate: string;
  lostLocation: string;
  reportDate: string;
  status: string;
  imageUrl?: string | null;
  user?: AppUser;
  category?: Category;
}

interface FoundItem {
  foundItemId: number;
  itemName: string;
  description: string;
  foundDate: string;
  foundLocation: string;
  reportDate: string;
  storageLocation?: string | null;
  status: string;
  imageUrl?: string | null;
  finderName: string;
  categoryName: string;
}

interface Claim {
  claimId: number;
  claimDate: string;
  proofDescription: string;
  status:
    | 'Pending'
    | 'Approved'
    | 'Rejected'
    | 'Returned';
  claimantName: string;
  claimantEmail: string;
  claimantPhone?: string | null;
  user: AppUser;
  foundItem: FoundItem;
}

type AdminSection =
  | 'dashboard'
  | 'claims'
  | 'lost-items'
  | 'found-items'
  | 'users'
  | 'categories';

type ClaimFilter =
  | 'All'
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Returned';

type ConfirmationAction =
  | 'approve-claim'
  | 'reject-claim'
  | 'delete-lost-item'
  | 'delete-found-item'
  | 'suspend-user'
  | 'activate-user'
  | 'delete-category'
  | null;

type ConfirmationTone =
  | 'success'
  | 'danger';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class AdminComponent implements OnInit, OnDestroy {

  currentUser: LoggedInUser | null = null;

  users: AppUser[] = [];
  lostItems: LostItem[] = [];
  foundItems: FoundItem[] = [];
  claims: Claim[] = [];
  categories: Category[] = [];

  activeSection: AdminSection = 'dashboard';

  selectedClaimFilter: ClaimFilter = 'All';

  claimSearchText = '';
  lostSearchText = '';
  foundSearchText = '';
  userSearchText = '';
  categorySearchText = '';

  selectedClaim: Claim | null = null;

  isLoading = true;
  isUpdatingClaim = false;
  isSavingCategory = false;
  isDeleting = false;
  isUpdatingUser = false;

  updatingClaimId: number | null = null;
  updatingUserId: number | null = null;
  deletingItemKey = '';

  errorMessage = '';
  successMessage = '';

  categoryForm = {
    categoryId: null as number | null,
    categoryName: '',
    description: ''
  };

  showConfirmationModal = false;
  confirmationAction: ConfirmationAction = null;
  confirmationTone: ConfirmationTone = 'danger';

  confirmationTitle = '';
  confirmationMessage = '';
  confirmationButtonText = '';

  confirmationClaim: Claim | null = null;
  confirmationLostItem: LostItem | null = null;
  confirmationFoundItem: FoundItem | null = null;
  confirmationUser: AppUser | null = null;
  confirmationCategory: Category | null = null;

  private readonly backendUrl =
    'http://localhost:8080';

  private autoRefreshTimer:
    ReturnType<typeof setInterval> | null = null;

  private readonly autoRefreshInterval =
    20000;

  constructor(
    private http: HttpClient,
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
            reason: 'admin'
          }
        }
      );

      return;
    }

    this.currentUser =
      this.authService.getCurrentUser();

    if (
      !this.currentUser ||
      this.currentUser.role
        ?.toLowerCase() !== 'admin'
    ) {

      window.alert(
        'You do not have permission to access the admin dashboard.'
      );

      this.router.navigate(['/']);

      return;
    }

    this.loadAdminData();
    this.startAutoRefresh();
  }

  ngOnDestroy(): void {

    this.stopAutoRefresh();
  }

  private startAutoRefresh(): void {

    this.stopAutoRefresh();

    this.autoRefreshTimer =
      setInterval(() => {

        this.refreshAdminDataSilently();

      }, this.autoRefreshInterval);
  }

  private stopAutoRefresh(): void {

    if (this.autoRefreshTimer) {

      clearInterval(
        this.autoRefreshTimer
      );

      this.autoRefreshTimer = null;
    }
  }

  loadAdminData(): void {

    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      users:
        this.http.get<AppUser[]>(
          `${this.backendUrl}/api/users`
        ),

      lostItems:
        this.http.get<LostItem[]>(
          `${this.backendUrl}/api/lost-items`
        ),

      foundItems:
        this.http.get<FoundItem[]>(
          `${this.backendUrl}/api/found-items`
        ),

      claims:
        this.http.get<Claim[]>(
          `${this.backendUrl}/api/claims`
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
          users,
          lostItems,
          foundItems,
          claims,
          categories
        }) => {

          this.users =
            Array.isArray(users)
              ? users
              : [];

          this.lostItems =
            Array.isArray(lostItems)
              ? lostItems
              : [];

          this.foundItems =
            Array.isArray(foundItems)
              ? foundItems
              : [];

          this.claims =
            Array.isArray(claims)
              ? claims
              : [];

          this.categories =
            Array.isArray(categories)
              ? categories
              : [];

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load admin data:',
            error
          );

          this.errorMessage =
            error?.status === 0
              ? 'Unable to connect to the backend. Please check whether Spring Boot is running.'
              : 'Unable to load the admin dashboard.';

          this.cdr.detectChanges();
        }
      });
  }

  private refreshAdminDataSilently(): void {

    forkJoin({
      users:
        this.http.get<AppUser[]>(
          `${this.backendUrl}/api/users`
        ),

      lostItems:
        this.http.get<LostItem[]>(
          `${this.backendUrl}/api/lost-items`
        ),

      foundItems:
        this.http.get<FoundItem[]>(
          `${this.backendUrl}/api/found-items`
        ),

      claims:
        this.http.get<Claim[]>(
          `${this.backendUrl}/api/claims`
        ),

      categories:
        this.http.get<Category[]>(
          `${this.backendUrl}/api/categories`
        )
    })
      .subscribe({
        next: ({
          users,
          lostItems,
          foundItems,
          claims,
          categories
        }) => {

          this.users =
            Array.isArray(users)
              ? users
              : [];

          this.lostItems =
            Array.isArray(lostItems)
              ? lostItems
              : [];

          this.foundItems =
            Array.isArray(foundItems)
              ? foundItems
              : [];

          this.claims =
            Array.isArray(claims)
              ? claims
              : [];

          this.categories =
            Array.isArray(categories)
              ? categories
              : [];

          if (this.selectedClaim) {

            this.selectedClaim =
              this.claims.find(
                claim =>
                  claim.claimId ===
                  this.selectedClaim?.claimId
              ) ?? null;
          }

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Automatic admin refresh failed:',
            error
          );
        }
      });
  }

  showSection(
    section: AdminSection
  ): void {

    this.activeSection = section;
    this.clearMessages();
    this.selectedClaim = null;

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  get sectionTitle(): string {

    switch (this.activeSection) {
      case 'claims':
        return 'Manage Claims';

      case 'lost-items':
        return 'Manage Lost Items';

      case 'found-items':
        return 'Manage Found Items';

      case 'users':
        return 'Manage Users';

      case 'categories':
        return 'Manage Categories';

      default:
        return 'Admin Dashboard';
    }
  }

  get sectionDescription(): string {

    switch (this.activeSection) {
      case 'claims':
        return 'Review and manage ownership claims.';

      case 'lost-items':
        return 'Review and remove lost-item reports.';

      case 'found-items':
        return 'Review and remove found-item reports.';

      case 'users':
        return 'View accounts and manage user access.';

      case 'categories':
        return 'Create, edit and remove item categories.';

      default:
        return 'Review CampusFind activity and manage the system.';
    }
  }

  get totalUsers(): number {
    return this.users.length;
  }

  get totalLostItems(): number {
    return this.lostItems.length;
  }

  get totalFoundItems(): number {
    return this.foundItems.length;
  }

  get totalClaims(): number {
    return this.claims.length;
  }

  get pendingClaimCount(): number {

    return this.claims.filter(
      claim =>
        claim.status
          ?.toLowerCase() ===
        'pending'
    ).length;
  }

  get approvedClaimCount(): number {

    return this.claims.filter(
      claim =>
        claim.status
          ?.toLowerCase() ===
        'approved'
    ).length;
  }

  get rejectedClaimCount(): number {

    return this.claims.filter(
      claim =>
        claim.status
          ?.toLowerCase() ===
        'rejected'
    ).length;
  }

  get returnedItemCount(): number {

    const returnedLostItems =
      this.lostItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'returned'
      ).length;

    const returnedFoundItems =
      this.foundItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'returned'
      ).length;

    return (
      returnedLostItems +
      returnedFoundItems
    );
  }

  get recentClaims(): Claim[] {

    return [...this.claims]
      .sort(
        (
          firstClaim,
          secondClaim
        ) => {

          const dateDifference =
            new Date(
              secondClaim.claimDate
            ).getTime() -
            new Date(
              firstClaim.claimDate
            ).getTime();

          if (dateDifference !== 0) {
            return dateDifference;
          }

          return (
            secondClaim.claimId -
            firstClaim.claimId
          );
        }
      )
      .slice(0, 6);
  }

  get filteredClaims(): Claim[] {

    let items =
      [...this.claims];

    if (
      this.selectedClaimFilter !==
      'All'
    ) {

      items = items.filter(
        claim =>
          claim.status
            ?.toLowerCase() ===
          this.selectedClaimFilter
            .toLowerCase()
      );
    }

    const search =
      this.claimSearchText
        .trim()
        .toLowerCase();

    if (search) {

      items = items.filter(
        claim =>
          claim.claimantName
            ?.toLowerCase()
            .includes(search) ||

          claim.claimantEmail
            ?.toLowerCase()
            .includes(search) ||

          claim.proofDescription
            ?.toLowerCase()
            .includes(search) ||

          claim.foundItem
            ?.itemName
            ?.toLowerCase()
            .includes(search)
      );
    }

    return items.sort(
      (a, b) => {

        const dateDifference =
          new Date(
            b.claimDate
          ).getTime() -
          new Date(
            a.claimDate
          ).getTime();

        if (dateDifference !== 0) {
          return dateDifference;
        }

        return (
          b.claimId -
          a.claimId
        );
      }
    );
  }

  get filteredLostItems(): LostItem[] {

    const search =
      this.lostSearchText
        .trim()
        .toLowerCase();

    return [...this.lostItems]
      .filter(
        item =>
          !search ||

          item.itemName
            ?.toLowerCase()
            .includes(search) ||

          item.lostLocation
            ?.toLowerCase()
            .includes(search) ||

          item.description
            ?.toLowerCase()
            .includes(search) ||

          item.category
            ?.categoryName
            ?.toLowerCase()
            .includes(search) ||

          this.getUserFullName(
            item.user
          )
            .toLowerCase()
            .includes(search)
      )
      .sort(
        (a, b) => {

          const dateDifference =
            new Date(
              b.reportDate
            ).getTime() -
            new Date(
              a.reportDate
            ).getTime();

          if (dateDifference !== 0) {
            return dateDifference;
          }

          return (
            b.lostItemId -
            a.lostItemId
          );
        }
      );
  }

  get filteredFoundItems(): FoundItem[] {

    const search =
      this.foundSearchText
        .trim()
        .toLowerCase();

    return [...this.foundItems]
      .filter(
        item =>
          !search ||

          item.itemName
            ?.toLowerCase()
            .includes(search) ||

          item.foundLocation
            ?.toLowerCase()
            .includes(search) ||

          item.description
            ?.toLowerCase()
            .includes(search) ||

          item.categoryName
            ?.toLowerCase()
            .includes(search) ||

          item.finderName
            ?.toLowerCase()
            .includes(search)
      )
      .sort(
        (a, b) => {

          const dateDifference =
            new Date(
              b.reportDate
            ).getTime() -
            new Date(
              a.reportDate
            ).getTime();

          if (dateDifference !== 0) {
            return dateDifference;
          }

          return (
            b.foundItemId -
            a.foundItemId
          );
        }
      );
  }

  get filteredUsers(): AppUser[] {

    const search =
      this.userSearchText
        .trim()
        .toLowerCase();

    return [...this.users]
      .filter(
        user =>
          !search ||

          user.firstName
            ?.toLowerCase()
            .includes(search) ||

          user.lastName
            ?.toLowerCase()
            .includes(search) ||

          user.email
            ?.toLowerCase()
            .includes(search) ||

          user.role
            ?.toLowerCase()
            .includes(search) ||

          user.status
            ?.toLowerCase()
            .includes(search)
      )
      .sort(
        (a, b) =>
          b.userId -
          a.userId
      );
  }

  get filteredCategories(): Category[] {

    const search =
      this.categorySearchText
        .trim()
        .toLowerCase();

    return [...this.categories]
      .filter(
        category =>
          !search ||

          category.categoryName
            ?.toLowerCase()
            .includes(search) ||

          category.description
            ?.toLowerCase()
            .includes(search)
      )
      .sort(
        (a, b) =>
          a.categoryName.localeCompare(
            b.categoryName
          )
      );
  }

  openClaim(
    claim: Claim
  ): void {

    this.selectedClaim = claim;
  }

  closeClaim(): void {

    if (
      this.isUpdatingClaim ||
      this.showConfirmationModal
    ) {
      return;
    }

    this.selectedClaim = null;
  }

  approveClaim(
    claim: Claim
  ): void {

    this.resetConfirmationTargets();

    this.confirmationAction =
      'approve-claim';

    this.confirmationTone =
      'success';

    this.confirmationTitle =
      'Approve this claim?';

    this.confirmationMessage =
      `Approve the claim for "${claim.foundItem?.itemName}" submitted by ${claim.claimantName}?`;

    this.confirmationButtonText =
      'Approve Claim';

    this.confirmationClaim =
      claim;

    this.showConfirmationModal =
      true;
  }

  rejectClaim(
    claim: Claim
  ): void {

    this.resetConfirmationTargets();

    this.confirmationAction =
      'reject-claim';

    this.confirmationTone =
      'danger';

    this.confirmationTitle =
      'Reject this claim?';

    this.confirmationMessage =
      `Reject the claim for "${claim.foundItem?.itemName}" submitted by ${claim.claimantName}?`;

    this.confirmationButtonText =
      'Reject Claim';

    this.confirmationClaim =
      claim;

    this.showConfirmationModal =
      true;
  }

  deleteLostItem(
    item: LostItem
  ): void {

    this.resetConfirmationTargets();

    this.confirmationAction =
      'delete-lost-item';

    this.confirmationTone =
      'danger';

    this.confirmationTitle =
      'Delete lost-item report?';

    this.confirmationMessage =
      `Delete the lost-item report "${item.itemName}"? This action cannot be undone.`;

    this.confirmationButtonText =
      'Delete Report';

    this.confirmationLostItem =
      item;

    this.showConfirmationModal =
      true;
  }

  deleteFoundItem(
    item: FoundItem
  ): void {

    this.resetConfirmationTargets();

    this.confirmationAction =
      'delete-found-item';

    this.confirmationTone =
      'danger';

    this.confirmationTitle =
      'Delete found-item report?';

    this.confirmationMessage =
      `Delete the found-item report "${item.itemName}"? This action cannot be undone.`;

    this.confirmationButtonText =
      'Delete Report';

    this.confirmationFoundItem =
      item;

    this.showConfirmationModal =
      true;
  }

  suspendUser(
    user: AppUser
  ): void {

    if (
      user.userId ===
      this.currentUser?.userId
    ) {

      this.errorMessage =
        'You cannot suspend your own admin account.';

      return;
    }

    if (
      user.role
        ?.toLowerCase() === 'admin'
    ) {

      this.errorMessage =
        'Administrator accounts cannot be suspended.';

      return;
    }

    this.resetConfirmationTargets();

    this.confirmationAction =
      'suspend-user';

    this.confirmationTone =
      'danger';

    this.confirmationTitle =
      'Suspend user account?';

    this.confirmationMessage =
      `Suspend the account belonging to ${this.getUserFullName(user)}? The user will not be able to log in until the account is activated again.`;

    this.confirmationButtonText =
      'Suspend User';

    this.confirmationUser =
      user;

    this.showConfirmationModal =
      true;
  }

  activateUser(
    user: AppUser
  ): void {

    this.resetConfirmationTargets();

    this.confirmationAction =
      'activate-user';

    this.confirmationTone =
      'success';

    this.confirmationTitle =
      'Activate user account?';

    this.confirmationMessage =
      `Activate the account belonging to ${this.getUserFullName(user)}? The user will be able to log in again.`;

    this.confirmationButtonText =
      'Activate User';

    this.confirmationUser =
      user;

    this.showConfirmationModal =
      true;
  }

  deleteCategory(
    category: Category
  ): void {

    this.resetConfirmationTargets();

    this.confirmationAction =
      'delete-category';

    this.confirmationTone =
      'danger';

    this.confirmationTitle =
      'Delete category?';

    this.confirmationMessage =
      `Delete the category "${category.categoryName}"? Categories used by existing items cannot be deleted.`;

    this.confirmationButtonText =
      'Delete Category';

    this.confirmationCategory =
      category;

    this.showConfirmationModal =
      true;
  }

  closeConfirmationModal(): void {

    if (
      this.isUpdatingClaim ||
      this.isDeleting ||
      this.isUpdatingUser
    ) {
      return;
    }

    this.showConfirmationModal =
      false;

    this.confirmationAction =
      null;

    this.resetConfirmationTargets();
  }

  confirmSelectedAction(): void {

    switch (this.confirmationAction) {

      case 'approve-claim':

        if (this.confirmationClaim) {
          this.performClaimUpdate(
            this.confirmationClaim,
            'Approved'
          );
        }

        break;

      case 'reject-claim':

        if (this.confirmationClaim) {
          this.performClaimUpdate(
            this.confirmationClaim,
            'Rejected'
          );
        }

        break;

      case 'delete-lost-item':

        if (this.confirmationLostItem) {
          this.performLostItemDelete(
            this.confirmationLostItem
          );
        }

        break;

      case 'delete-found-item':

        if (this.confirmationFoundItem) {
          this.performFoundItemDelete(
            this.confirmationFoundItem
          );
        }

        break;

      case 'suspend-user':

        if (this.confirmationUser) {
          this.performUserStatusUpdate(
            this.confirmationUser,
            'Suspended'
          );
        }

        break;

      case 'activate-user':

        if (this.confirmationUser) {
          this.performUserStatusUpdate(
            this.confirmationUser,
            'Active'
          );
        }

        break;

      case 'delete-category':

        if (this.confirmationCategory) {
          this.performCategoryDelete(
            this.confirmationCategory
          );
        }

        break;
    }
  }

  private performClaimUpdate(
    claim: Claim,
    status:
      'Approved' |
      'Rejected'
  ): void {

    this.clearMessages();

    this.isUpdatingClaim = true;

    this.updatingClaimId =
      claim.claimId;

    this.http
      .put<Claim>(
        `${this.backendUrl}/api/claims/${claim.claimId}`,
        {
          status
        }
      )
      .pipe(
        finalize(() => {

          this.isUpdatingClaim = false;
          this.updatingClaimId = null;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (updatedClaim) => {

          const claimIndex =
            this.claims.findIndex(
              existingClaim =>
                existingClaim.claimId ===
                updatedClaim.claimId
            );

          if (claimIndex !== -1) {

            this.claims[claimIndex] =
              updatedClaim;

            this.claims = [
              ...this.claims
            ];
          }

          if (
            this.selectedClaim?.claimId ===
            updatedClaim.claimId
          ) {

            this.selectedClaim =
              updatedClaim;
          }

          this.updateFoundItemFromClaim(
            updatedClaim
          );

          this.successMessage =
            status === 'Approved'
              ? 'The claim was approved successfully.'
              : 'The claim was rejected successfully.';

          this.showConfirmationModal =
            false;

          this.confirmationAction =
            null;

          this.resetConfirmationTargets();

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to update claim:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to update the claim.'
            );

          this.showConfirmationModal =
            false;

          this.confirmationAction =
            null;

          this.resetConfirmationTargets();

          this.cdr.detectChanges();
        }
      });
  }

  private performLostItemDelete(
    item: LostItem
  ): void {

    const key =
      `lost-${item.lostItemId}`;

    this.startDelete(key);

    this.http
      .delete(
        `${this.backendUrl}/api/lost-items/${item.lostItemId}`,
        {
          responseType: 'text'
        }
      )
      .pipe(
        finalize(() => {
          this.finishDelete();
        })
      )
      .subscribe({
        next: () => {

          this.lostItems =
            this.lostItems.filter(
              existingItem =>
                existingItem.lostItemId !==
                item.lostItemId
            );

          this.successMessage =
            'The lost-item report was deleted successfully.';

          this.finishConfirmation();
        },

        error: (error) => {

          console.error(
            'Failed to delete lost item:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to delete the lost-item report.'
            );

          this.finishConfirmation();
        }
      });
  }

  private performFoundItemDelete(
    item: FoundItem
  ): void {

    const key =
      `found-${item.foundItemId}`;

    this.startDelete(key);

    this.http
      .delete(
        `${this.backendUrl}/api/found-items/${item.foundItemId}`,
        {
          responseType: 'text'
        }
      )
      .pipe(
        finalize(() => {
          this.finishDelete();
        })
      )
      .subscribe({
        next: () => {

          this.foundItems =
            this.foundItems.filter(
              existingItem =>
                existingItem.foundItemId !==
                item.foundItemId
            );

          this.successMessage =
            'The found-item report was deleted successfully.';

          this.finishConfirmation();
        },

        error: (error) => {

          console.error(
            'Failed to delete found item:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to delete the found-item report.'
            );

          this.finishConfirmation();
        }
      });
  }

  private performUserStatusUpdate(
    user: AppUser,
    status:
      'Active' |
      'Suspended'
  ): void {

    this.clearMessages();

    this.isUpdatingUser = true;
    this.updatingUserId =
      user.userId;

    const endpoint =
      status === 'Suspended'
        ? 'suspend'
        : 'activate';

    this.http
      .put<AppUser>(
        `${this.backendUrl}/api/users/${user.userId}/${endpoint}`,
        {}
      )
      .pipe(
        finalize(() => {

          this.isUpdatingUser = false;
          this.updatingUserId = null;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (updatedUser) => {

          const userIndex =
            this.users.findIndex(
              existingUser =>
                existingUser.userId ===
                updatedUser.userId
            );

          if (userIndex !== -1) {

            this.users[userIndex] =
              updatedUser;

            this.users = [
              ...this.users
            ];
          }

          this.successMessage =
            status === 'Suspended'
              ? 'The user account was suspended successfully.'
              : 'The user account was activated successfully.';

          this.finishConfirmation();
        },

        error: (error) => {

          console.error(
            'Failed to update user status:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              status === 'Suspended'
                ? 'Unable to suspend the user account.'
                : 'Unable to activate the user account.'
            );

          this.finishConfirmation();
        }
      });
  }

  private performCategoryDelete(
    category: Category
  ): void {

    const key =
      `category-${category.categoryId}`;

    this.startDelete(key);

    this.http
      .delete(
        `${this.backendUrl}/api/categories/${category.categoryId}`
      )
      .pipe(
        finalize(() => {
          this.finishDelete();
        })
      )
      .subscribe({
        next: () => {

          this.categories =
            this.categories.filter(
              existingCategory =>
                existingCategory.categoryId !==
                category.categoryId
            );

          if (
            this.categoryForm.categoryId ===
            category.categoryId
          ) {
            this.resetCategoryForm();
          }

          this.successMessage =
            'The category was deleted successfully.';

          this.finishConfirmation();
        },

        error: (error) => {

          console.error(
            'Failed to delete category:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              'This category may already be used by an item and cannot be deleted.'
            );

          this.finishConfirmation();
        }
      });
  }

  private finishConfirmation(): void {

    this.showConfirmationModal =
      false;

    this.confirmationAction =
      null;

    this.resetConfirmationTargets();

    this.cdr.detectChanges();
  }

  private resetConfirmationTargets(): void {

    this.confirmationClaim = null;
    this.confirmationLostItem = null;
    this.confirmationFoundItem = null;
    this.confirmationUser = null;
    this.confirmationCategory = null;
  }

  private updateFoundItemFromClaim(
    claim: Claim
  ): void {

    const foundItemId =
      claim.foundItem?.foundItemId;

    if (!foundItemId) {
      return;
    }

    const index =
      this.foundItems.findIndex(
        item =>
          item.foundItemId ===
          foundItemId
      );

    if (index === -1) {
      return;
    }

    this.foundItems[index] = {
      ...this.foundItems[index],
      status:
        claim.status === 'Rejected'
          ? 'Available'
          : 'Claimed'
    };

    this.foundItems = [
      ...this.foundItems
    ];
  }

  isClaimUpdating(
    claimId: number
  ): boolean {

    return (
      this.isUpdatingClaim &&
      this.updatingClaimId ===
        claimId
    );
  }

  editCategory(
    category: Category
  ): void {

    this.categoryForm = {
      categoryId:
        category.categoryId,

      categoryName:
        category.categoryName,

      description:
        category.description || ''
    };

    setTimeout(() => {

      document
        .getElementById('category-form')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });

    });
  }

  cancelCategoryEdit(): void {

    this.resetCategoryForm();
  }

  saveCategory(): void {

    this.clearMessages();

    const categoryName =
      this.categoryForm.categoryName
        .trim();

    const description =
      this.categoryForm.description
        .trim();

    if (!categoryName) {

      this.errorMessage =
        'Category name is required.';

      return;
    }

    const request = {
      categoryName,
      description
    };

    this.isSavingCategory = true;

    const categoryId =
      this.categoryForm.categoryId;

    const requestObservable =
      categoryId
        ? this.http.put<Category>(
            `${this.backendUrl}/api/categories/${categoryId}`,
            request
          )
        : this.http.post<Category>(
            `${this.backendUrl}/api/categories`,
            request
          );

    requestObservable
      .pipe(
        finalize(() => {

          this.isSavingCategory = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (savedCategory) => {

          if (categoryId) {

            const index =
              this.categories.findIndex(
                category =>
                  category.categoryId ===
                  categoryId
              );

            if (index !== -1) {
              this.categories[index] =
                savedCategory;
            }

            this.categories = [
              ...this.categories
            ];

            this.successMessage =
              'The category was updated successfully.';

          } else {

            this.categories = [
              ...this.categories,
              savedCategory
            ];

            this.successMessage =
              'The category was created successfully.';
          }

          this.resetCategoryForm();
        },

        error: (error) => {

          console.error(
            'Failed to save category:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(
              error,
              'Unable to save the category.'
            );
        }
      });
  }

  private resetCategoryForm(): void {

    this.categoryForm = {
      categoryId: null,
      categoryName: '',
      description: ''
    };
  }

  private startDelete(
    key: string
  ): void {

    this.clearMessages();

    this.isDeleting = true;
    this.deletingItemKey = key;
  }

  private finishDelete(): void {

    this.isDeleting = false;
    this.deletingItemKey = '';

    this.cdr.detectChanges();
  }

  isDeletingItem(
    key: string
  ): boolean {

    return (
      this.isDeleting &&
      this.deletingItemKey === key
    );
  }

  isUserUpdating(
    userId: number
  ): boolean {

    return (
      this.isUpdatingUser &&
      this.updatingUserId === userId
    );
  }

  get confirmationInProgress(): boolean {

    return (
      this.isUpdatingClaim ||
      this.isDeleting ||
      this.isUpdatingUser
    );
  }

  clearMessages(): void {

    this.errorMessage = '';
    this.successMessage = '';
  }

  getUserFullName(
    user?: AppUser | null
  ): string {

    if (!user) {
      return 'Unknown user';
    }

    const fullName =
      `${user.firstName || ''} ${user.lastName || ''}`
        .trim();

    return (
      fullName ||
      user.email ||
      'Unknown user'
    );
  }

  getInitials(
    user?: AppUser | LoggedInUser | null
  ): string {

    if (!user) {
      return 'U';
    }

    const firstInitial =
      user.firstName
        ?.charAt(0)
        .toUpperCase() || '';

    const lastInitial =
      user.lastName
        ?.charAt(0)
        .toUpperCase() || '';

    return (
      firstInitial +
      lastInitial
    ) || 'U';
  }

  getImageUrl(
    imageUrl:
      string | null | undefined
  ): string {

    if (!imageUrl) {
      return '';
    }

    if (
      imageUrl.startsWith('http://') ||
      imageUrl.startsWith('https://') ||
      imageUrl.startsWith('data:')
    ) {
      return imageUrl;
    }

    if (imageUrl.startsWith('/')) {
      return (
        `${this.backendUrl}${imageUrl}`
      );
    }

    return (
      `${this.backendUrl}/${imageUrl}`
    );
  }

  private getErrorMessage(
    error: any,
    fallbackMessage: string
  ): string {

    if (error?.status === 0) {
      return 'Unable to connect to the backend.';
    }

    if (error?.error?.message) {
      return error.error.message;
    }

    if (
      typeof error?.error ===
      'string'
    ) {

      try {

        const parsedError =
          JSON.parse(error.error);

        if (parsedError.message) {
          return parsedError.message;
        }

      } catch {

        return (
          error.error ||
          fallbackMessage
        );
      }
    }

    return fallbackMessage;
  }
}
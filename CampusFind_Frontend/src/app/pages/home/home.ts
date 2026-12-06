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
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  forkJoin
} from 'rxjs';

import {
  finalize
} from 'rxjs/operators';

interface Category {
  categoryId: number;
  categoryName: string;
}

interface LostItem {
  lostItemId: number;
  itemName: string;
  description?: string;
  lostDate: string;
  lostLocation: string;
  reportDate?: string;
  status: string;
  imageUrl?: string | null;
  category?: Category;
}

interface FoundItem {
  foundItemId: number;
  itemName: string;
  description?: string;
  foundDate: string;
  foundLocation: string;
  reportDate?: string;
  status: string;
  imageUrl?: string | null;
  category?: Category;
}

interface RecentItem {
  id: number;
  itemName: string;
  location: string;
  itemDate: string;
  reportDate: string;
  status: string;
  type: 'Lost' | 'Found';
  imageUrl: string | null;
  categoryName: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent
  implements OnInit, OnDestroy {

  recentItems: RecentItem[] = [];

  lostItemCount = 0;
  foundItemCount = 0;
  returnedItemCount = 0;
  successRate = 0;

  isLoading = true;
  errorMessage = '';

  showWelcomeMessage = false;
  welcomeName = '';

  private welcomeTimer:
    ReturnType<typeof setTimeout> | null = null;

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.showWelcomeToast();
    this.loadHomeData();
  }

  ngOnDestroy(): void {
    if (this.welcomeTimer) {
      clearTimeout(
        this.welcomeTimer
      );

      this.welcomeTimer = null;
    }
  }

  private showWelcomeToast(): void {

    const welcomeName =
      this.activatedRoute
        .snapshot
        .queryParamMap
        .get('welcome');

    if (!welcomeName) {
      return;
    }

    this.welcomeName =
      welcomeName;

    this.showWelcomeMessage =
      true;

    this.welcomeTimer =
      setTimeout(() => {
        this.closeWelcomeMessage();
      }, 4000);

    this.router.navigate(
      [],
      {
        relativeTo:
          this.activatedRoute,

        queryParams: {
          welcome: null
        },

        queryParamsHandling:
          'merge',

        replaceUrl: true
      }
    );
  }

  loadHomeData(): void {

    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      lostItems:
        this.http.get<LostItem[]>(
          `${this.backendUrl}/api/lost-items`
        ),

      foundItems:
        this.http.get<FoundItem[]>(
          `${this.backendUrl}/api/found-items`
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
          lostItems,
          foundItems
        }) => {

          const safeLostItems =
            Array.isArray(lostItems)
              ? lostItems
              : [];

          const safeFoundItems =
            Array.isArray(foundItems)
              ? foundItems
              : [];

          this.calculateStatistics(
            safeLostItems,
            safeFoundItems
          );

          this.createRecentItems(
            safeLostItems,
            safeFoundItems
          );

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load homepage data:',
            error
          );

          this.errorMessage =
            'Unable to load the latest CampusFind information. Please check whether the backend is running.';

          this.cdr.detectChanges();
        }
      });
  }

  private calculateStatistics(
    lostItems: LostItem[],
    foundItems: FoundItem[]
  ): void {

    this.lostItemCount =
      lostItems.length;

    this.foundItemCount =
      foundItems.length;

    const returnedLostItems =
      lostItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'returned'
      ).length;

    const returnedFoundItems =
      foundItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'returned'
      ).length;

    this.returnedItemCount =
      returnedLostItems +
      returnedFoundItems;

    const totalReportedItems =
      this.lostItemCount +
      this.foundItemCount;

    this.successRate =
      totalReportedItems > 0
        ? Math.round(
            (
              this.returnedItemCount /
              totalReportedItems
            ) * 100
          )
        : 0;
  }

  private createRecentItems(
    lostItems: LostItem[],
    foundItems: FoundItem[]
  ): void {

    const mappedLostItems:
      RecentItem[] =
      lostItems.map(
        item => ({
          id:
            item.lostItemId,

          itemName:
            item.itemName,

          location:
            item.lostLocation,

          itemDate:
            item.lostDate,

          reportDate:
            item.reportDate ||
            item.lostDate,

          status:
            item.status,

          type:
            'Lost',

          imageUrl:
            item.imageUrl || null,

          categoryName:
            item.category
              ?.categoryName ||
            'Other'
        })
      );

    const mappedFoundItems:
      RecentItem[] =
      foundItems.map(
        item => ({
          id:
            item.foundItemId,

          itemName:
            item.itemName,

          location:
            item.foundLocation,

          itemDate:
            item.foundDate,

          reportDate:
            item.reportDate ||
            item.foundDate,

          status:
            item.status,

          type:
            'Found',

          imageUrl:
            item.imageUrl || null,

          categoryName:
            item.category
              ?.categoryName ||
            'Other'
        })
      );

    this.recentItems = [
      ...mappedLostItems,
      ...mappedFoundItems
    ]
      .sort(
        (
          firstItem,
          secondItem
        ) => {

          const firstDate =
            new Date(
              firstItem.reportDate
            ).getTime();

          const secondDate =
            new Date(
              secondItem.reportDate
            ).getTime();

          const dateDifference =
            secondDate -
            firstDate;

          if (
            dateDifference !== 0
          ) {
            return dateDifference;
          }

          if (
            firstItem.type ===
            secondItem.type
          ) {
            return (
              secondItem.id -
              firstItem.id
            );
          }

          return (
            secondItem.id -
            firstItem.id
          );
        }
      )
      .slice(0, 5);
  }

  getImageUrl(
    imageUrl: string | null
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

  handleImageError(
    event: Event
  ): void {

    const image =
      event.target as HTMLImageElement;

    image.style.display =
      'none';

    const imageContainer =
      image.parentElement;

    const placeholder =
      imageContainer
        ?.querySelector(
          '.recent-placeholder'
        ) as HTMLElement | null;

    if (placeholder) {
      placeholder.style.display =
        'flex';
    }
  }

  closeWelcomeMessage(): void {

    this.showWelcomeMessage =
      false;

    if (this.welcomeTimer) {
      clearTimeout(
        this.welcomeTimer
      );

      this.welcomeTimer = null;
    }
  }
}
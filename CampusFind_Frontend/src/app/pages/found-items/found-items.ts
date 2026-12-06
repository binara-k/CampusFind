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
  RouterLink
} from '@angular/router';

import {
  finalize
} from 'rxjs';

interface Category {
  categoryId: number;
  categoryName: string;
  description?: string;
}

interface FoundItem {
  foundItemId: number;
  itemName: string;
  description: string;
  finderName: string;
  foundDate: string;
  foundLocation: string;
  reportDate: string;
  storageLocation: string | null;
  status:
    | 'Available'
    | 'Claimed'
    | 'Returned';
  imageUrl: string | null;
  categoryName: string;
}

@Component({
  selector: 'app-found-items',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './found-items.html',
  styleUrl: './found-items.css'
})
export class FoundItemsComponent
  implements OnInit {

  foundItems: FoundItem[] = [];
  categories: Category[] = [];

  searchText = '';

  selectedCategoryName = '';

  selectedSort = 'newest';

  isLoading = true;
  errorMessage = '';

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    this.loadFoundItems();
    this.loadCategories();
  }

  loadFoundItems(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.http
      .get<FoundItem[]>(
        `${this.backendUrl}/api/found-items`
      )
      .pipe(
        finalize(() => {

          this.isLoading = false;

          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {

          console.log(
            'Found items received:',
            response
          );

          this.foundItems =
            Array.isArray(response)
              ? response.map(
                  item => ({
                    ...item,

                    itemName:
                      item.itemName?.trim() ||
                      'Unnamed Item',

                    description:
                      item.description?.trim() ||
                      'No description provided.',

                    finderName:
                      item.finderName?.trim() ||
                      'Unknown Finder',

                    foundLocation:
                      item.foundLocation?.trim() ||
                      'Location not provided',

                    categoryName:
                      item.categoryName?.trim() ||
                      'Uncategorized',

                    status:
                      item.status ||
                      'Available',

                    storageLocation:
                      item.storageLocation?.trim() ||
                      null,

                    imageUrl:
                      item.imageUrl?.trim() ||
                      null
                  })
                )
              : [];

          this.cdr.detectChanges();
        },

        error: error => {

          console.error(
            'Failed to load found items:',
            error
          );

          this.foundItems = [];

          if (error?.status === 0) {

            this.errorMessage =
              'Unable to connect to the backend. Please check whether Spring Boot is running.';

          } else {

            this.errorMessage =
              error?.error?.message ||
              'Unable to load found items. Please try again.';
          }

          this.cdr.detectChanges();
        }
      });
  }

  loadCategories(): void {

    this.http
      .get<Category[]>(
        `${this.backendUrl}/api/categories`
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

          this.cdr.detectChanges();
        }
      });
  }

  get filteredFoundItems():
    FoundItem[] {

    let items =
      [...this.foundItems];

    const search =
      this.searchText
        .trim()
        .toLowerCase();

    if (search) {

      items = items.filter(
        item =>

          item.itemName
            .toLowerCase()
            .includes(search)

          ||

          item.description
            .toLowerCase()
            .includes(search)

          ||

          item.foundLocation
            .toLowerCase()
            .includes(search)

          ||

          (
            item.storageLocation
              ?.toLowerCase()
              .includes(search)
            ??
            false
          )

          ||

          item.categoryName
            .toLowerCase()
            .includes(search)

          ||

          item.finderName
            .toLowerCase()
            .includes(search)
      );
    }

    if (
      this.selectedCategoryName
    ) {

      const selectedCategory =
        this.selectedCategoryName
          .trim()
          .toLowerCase();

      items = items.filter(
        item =>
          item.categoryName
            .trim()
            .toLowerCase()
          ===
          selectedCategory
      );
    }

    items.sort(
      (
        first,
        second
      ) => {

        if (
          this.selectedSort ===
          'oldest'
        ) {

          const dateDifference =
            this.getDateValue(
              first.reportDate
            )
            -
            this.getDateValue(
              second.reportDate
            );

          if (
            dateDifference !== 0
          ) {
            return dateDifference;
          }

          return (
            first.foundItemId
            -
            second.foundItemId
          );
        }

        if (
          this.selectedSort ===
          'az'
        ) {

          return first.itemName
            .localeCompare(
              second.itemName
            );
        }

        if (
          this.selectedSort ===
          'za'
        ) {

          return second.itemName
            .localeCompare(
              first.itemName
            );
        }

        const dateDifference =
          this.getDateValue(
            second.reportDate
          )
          -
          this.getDateValue(
            first.reportDate
          );

        if (
          dateDifference !== 0
        ) {
          return dateDifference;
        }

        return (
          second.foundItemId
          -
          first.foundItemId
        );
      }
    );

    return items;
  }

  getImageUrl(
    imageUrl:
      string | null
  ): string {

    if (!imageUrl) {
      return '';
    }

    const cleanedImageUrl =
      imageUrl.trim();

    if (!cleanedImageUrl) {
      return '';
    }

    if (
      cleanedImageUrl.startsWith(
        'http://'
      )
      ||
      cleanedImageUrl.startsWith(
        'https://'
      )
      ||
      cleanedImageUrl.startsWith(
        'data:'
      )
    ) {
      return cleanedImageUrl;
    }

    if (
      cleanedImageUrl.startsWith('/')
    ) {

      return (
        `${this.backendUrl}${cleanedImageUrl}`
      );
    }

    return (
      `${this.backendUrl}/${cleanedImageUrl}`
    );
  }

  handleImageError(
    event: Event
  ): void {

    const image =
      event.target as HTMLImageElement;

    image.style.display = 'none';

    const wrapper =
      image.parentElement;

    const placeholder =
      wrapper?.querySelector(
        '.thumb-placeholder'
      ) as HTMLElement | null;

    if (placeholder) {

      placeholder.classList.remove(
        'thumb-placeholder-hidden'
      );
    }
  }

  getStatusClass(
    status: string
  ): string {

    switch (
      status
        .trim()
        .toLowerCase()
    ) {

      case 'available':
        return 'badge-green';

      case 'claimed':
        return 'badge-orange';

      case 'returned':
        return 'badge-blue';

      default:
        return 'badge-gray';
    }
  }

  isValidDate(
    dateValue:
      string | null | undefined
  ): boolean {

    if (!dateValue) {
      return false;
    }

    return !Number.isNaN(
      new Date(
        dateValue
      ).getTime()
    );
  }

  private getDateValue(
    dateValue:
      string | null | undefined
  ): number {

    if (!dateValue) {
      return 0;
    }

    const date =
      new Date(
        dateValue
      ).getTime();

    return Number.isNaN(date)
      ? 0
      : date;
  }
}
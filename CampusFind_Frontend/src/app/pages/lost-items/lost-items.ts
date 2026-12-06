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
  HttpClient,
  HttpClientModule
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

interface AppUser {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: string;
  registrationDate: string;
  status: string;
}

interface LostItem {
  lostItemId: number;
  itemName: string;
  description: string;
  lostDate: string;
  lostLocation: string;
  reportDate: string;
  status:
    | 'Lost'
    | 'Matched'
    | 'Returned';
  imageUrl: string | null;
  user: AppUser;
  category: Category;
}

@Component({
  selector: 'app-lost-items',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterLink
  ],
  templateUrl: './lost-items.html',
  styleUrl: './lost-items.css'
})
export class LostItemsComponent
  implements OnInit {

  lostItems: LostItem[] = [];
  categories: Category[] = [];

  searchText = '';
  selectedCategoryId = '';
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
    this.loadLostItems();
    this.loadCategories();
  }

  loadLostItems(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.http
      .get<LostItem[]>(
        `${this.backendUrl}/api/lost-items`
      )
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {

          console.log(
            'Lost items received:',
            response
          );

          this.lostItems =
            Array.isArray(response)
              ? response
              : [];

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load lost items:',
            error
          );

          this.errorMessage =
            'Unable to load lost items. Please try again.';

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
        }
      });
  }

  get filteredLostItems():
    LostItem[] {

    let items =
      [...this.lostItems];

    const search =
      this.searchText
        .trim()
        .toLowerCase();

    if (search) {

      items = items.filter(
        item => {

          const itemName =
            item.itemName
              ?.toLowerCase() ?? '';

          const description =
            item.description
              ?.toLowerCase() ?? '';

          const location =
            item.lostLocation
              ?.toLowerCase() ?? '';

          const categoryName =
            item.category
              ?.categoryName
              ?.toLowerCase() ?? '';

          return (
            itemName.includes(search) ||
            description.includes(search) ||
            location.includes(search) ||
            categoryName.includes(search)
          );
        }
      );
    }

    if (this.selectedCategoryId) {

      const categoryId =
        Number(
          this.selectedCategoryId
        );

      items = items.filter(
        item =>
          item.category
            ?.categoryId ===
          categoryId
      );
    }

    items.sort((a, b) => {

      if (
        this.selectedSort ===
        'oldest'
      ) {

        const reportDateDifference =
          new Date(
            a.reportDate
          ).getTime() -
          new Date(
            b.reportDate
          ).getTime();

        if (
          reportDateDifference !== 0
        ) {
          return reportDateDifference;
        }

        return (
          a.lostItemId -
          b.lostItemId
        );
      }

      if (
        this.selectedSort ===
        'az'
      ) {

        return a.itemName
          .localeCompare(
            b.itemName
          );
      }

      if (
        this.selectedSort ===
        'za'
      ) {

        return b.itemName
          .localeCompare(
            a.itemName
          );
      }

      const reportDateDifference =
        new Date(
          b.reportDate
        ).getTime() -
        new Date(
          a.reportDate
        ).getTime();

      if (
        reportDateDifference !== 0
      ) {
        return reportDateDifference;
      }

      return (
        b.lostItemId -
        a.lostItemId
      );
    });

    return items;
  }

  getImageUrl(
    imageUrl: string | null
  ): string {

    if (!imageUrl) {
      return 'assets/images/photo.png';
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
}
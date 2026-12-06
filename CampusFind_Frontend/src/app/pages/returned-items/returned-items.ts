import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

interface Category {
  categoryId?: number;
  categoryName?: string;
}

interface AppUser {
  userId?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
}

interface FoundItem {
  foundItemId?: number;
  itemName?: string;
  description?: string;
  foundDate?: string;
  foundLocation?: string;
  reportDate?: string;
  storageLocation?: string;
  status?: string;
  imageUrl?: string | null;
  category?: Category;
  user?: AppUser;
}

interface Claim {
  claimId?: number;
  claimDate?: string;
  proofDescription?: string;
  status?: string;
  user?: AppUser;
  foundItem?: FoundItem;
}

interface ReturnRecord {
  returnId: number;
  returnDate: string;
  receiverName: string;
  remarks?: string | null;
  claim?: Claim;
}

@Component({
  selector: 'app-returned-items',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './returned-items.html',
  styleUrl: './returned-items.css'
})
export class ReturnedItemsComponent implements OnInit {

  returnRecords: ReturnRecord[] = [];

  searchText = '';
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
    this.loadReturnedItems();
  }

  loadReturnedItems(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.http
      .get<ReturnRecord[]>(
        `${this.backendUrl}/api/return-records`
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
            'Return records received:',
            response
          );

          this.returnRecords =
            Array.isArray(response)
              ? response
              : [];

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load returned items:',
            error
          );

          if (error?.status === 0) {

            this.errorMessage =
              'Unable to connect to the backend. Please check whether Spring Boot is running.';

          } else if (error?.status === 404) {

            this.errorMessage =
              'The return records endpoint was not found.';

          } else {

            this.errorMessage =
              'Unable to load returned items. Please try again.';
          }

          this.cdr.detectChanges();
        }
      });
  }

  get filteredReturnRecords(): ReturnRecord[] {

    let records =
      [...this.returnRecords];

    const search =
      this.searchText
        .trim()
        .toLowerCase();

    if (search) {

      records = records.filter(
        record => {

          const itemName =
            this.getItemName(record)
              .toLowerCase();

          const receiverName =
            record.receiverName
              ?.toLowerCase() || '';

          const location =
            this.getFoundLocation(record)
              .toLowerCase();

          const category =
            this.getCategoryName(record)
              .toLowerCase();

          const remarks =
            record.remarks
              ?.toLowerCase() || '';

          return (
            itemName.includes(search) ||
            receiverName.includes(search) ||
            location.includes(search) ||
            category.includes(search) ||
            remarks.includes(search)
          );
        }
      );
    }

    records.sort(
      (first, second) => {

        const firstDate =
          new Date(
            first.returnDate
          ).getTime();

        const secondDate =
          new Date(
            second.returnDate
          ).getTime();

        if (this.selectedSort === 'oldest') {
          return firstDate - secondDate;
        }

        if (this.selectedSort === 'az') {
          return this
            .getItemName(first)
            .localeCompare(
              this.getItemName(second)
            );
        }

        if (this.selectedSort === 'za') {
          return this
            .getItemName(second)
            .localeCompare(
              this.getItemName(first)
            );
        }

        return secondDate - firstDate;
      }
    );

    return records;
  }

  getItemId(
    record: ReturnRecord
  ): number | null {

    return (
      record.claim
        ?.foundItem
        ?.foundItemId ??
      null
    );
  }

  getItemName(
    record: ReturnRecord
  ): string {

    return (
      record.claim
        ?.foundItem
        ?.itemName ||
      'Returned Item'
    );
  }

  getFoundLocation(
    record: ReturnRecord
  ): string {

    return (
      record.claim
        ?.foundItem
        ?.foundLocation ||
      'Location not available'
    );
  }

  getCategoryName(
    record: ReturnRecord
  ): string {

    return (
      record.claim
        ?.foundItem
        ?.category
        ?.categoryName ||
      'Other'
    );
  }

  getImageUrl(
    record: ReturnRecord
  ): string {

    const imageUrl =
      record.claim
        ?.foundItem
        ?.imageUrl;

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
      return `${this.backendUrl}${imageUrl}`;
    }

    return `${this.backendUrl}/${imageUrl}`;
  }

  hasImage(
    record: ReturnRecord
  ): boolean {

    return Boolean(
      record.claim
        ?.foundItem
        ?.imageUrl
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
        '.returned-placeholder'
      ) as HTMLElement | null;

    if (placeholder) {
      placeholder.classList.remove(
        'placeholder-hidden'
      );
    }
  }
}
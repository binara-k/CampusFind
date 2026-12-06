import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import {
  finalize,
  forkJoin
} from 'rxjs';

interface LostItem {
  lostItemId: number;
  itemName: string;
  status: string;
  reportDate?: string;
}

interface FoundItem {
  foundItemId: number;
  itemName: string;
  status: string;
  reportDate?: string;
}

interface ReturnRecord {
  returnId: number;
  returnDate: string;
}

@Component({
  selector: 'app-statistics',
  standalone: true,

  imports: [
    CommonModule,
    RouterLink
  ],

  templateUrl: './statistics.html',
  styleUrl: './statistics.css'
})
export class StatisticsComponent
  implements OnInit {

  lostItemCount = 0;
  foundItemCount = 0;
  returnedItemCount = 0;
  totalReportCount = 0;
  successRate = 0;

  lostStatusCount = 0;
  matchedLostCount = 0;
  availableFoundCount = 0;
  claimedFoundCount = 0;

  lostBarHeight = 0;
  foundBarHeight = 0;
  returnedBarHeight = 0;

  isLoading = true;
  errorMessage = '';

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadStatistics();
  }

  loadStatistics(): void {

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
        ),

      returnRecords:
        this.http.get<ReturnRecord[]>(
          `${this.backendUrl}/api/return-records`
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
          foundItems,
          returnRecords
        }) => {

          const safeLostItems =
            Array.isArray(lostItems)
              ? lostItems
              : [];

          const safeFoundItems =
            Array.isArray(foundItems)
              ? foundItems
              : [];

          const safeReturnRecords =
            Array.isArray(returnRecords)
              ? returnRecords
              : [];

          this.calculateStatistics(
            safeLostItems,
            safeFoundItems,
            safeReturnRecords
          );

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load statistics:',
            error
          );

          if (error?.status === 0) {

            this.errorMessage =
              'Unable to connect to the backend. Please check whether Spring Boot is running.';

          } else {

            this.errorMessage =
              'Unable to load system statistics. Please try again.';
          }

          this.cdr.detectChanges();
        }
      });
  }

  private calculateStatistics(
    lostItems: LostItem[],
    foundItems: FoundItem[],
    returnRecords: ReturnRecord[]
  ): void {

    this.lostItemCount =
      lostItems.length;

    this.foundItemCount =
      foundItems.length;

    this.returnedItemCount =
      returnRecords.length;

    this.totalReportCount =
      this.lostItemCount +
      this.foundItemCount;

    this.successRate =
      this.totalReportCount > 0
        ? Math.round(
            (
              this.returnedItemCount /
              this.totalReportCount
            ) * 100
          )
        : 0;

    this.lostStatusCount =
      lostItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'lost'
      ).length;

    this.matchedLostCount =
      lostItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'matched'
      ).length;

    this.availableFoundCount =
      foundItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'available'
      ).length;

    this.claimedFoundCount =
      foundItems.filter(
        item =>
          item.status
            ?.toLowerCase() ===
          'claimed'
      ).length;

    this.calculateBarHeights();
  }

  private calculateBarHeights(): void {

    const largestValue =
      Math.max(
        this.lostItemCount,
        this.foundItemCount,
        this.returnedItemCount,
        1
      );

    this.lostBarHeight =
      this.getBarPercentage(
        this.lostItemCount,
        largestValue
      );

    this.foundBarHeight =
      this.getBarPercentage(
        this.foundItemCount,
        largestValue
      );

    this.returnedBarHeight =
      this.getBarPercentage(
        this.returnedItemCount,
        largestValue
      );
  }

  private getBarPercentage(
    value: number,
    largestValue: number
  ): number {

    if (value === 0) {
      return 4;
    }

    return Math.max(
      Math.round(
        (
          value /
          largestValue
        ) * 100
      ),
      8
    );
  }
}
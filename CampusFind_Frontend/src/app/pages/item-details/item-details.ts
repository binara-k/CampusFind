
import {
  ChangeDetectorRef,
  Component,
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
  AuthService
} from '../../services/auth';

interface Category {
  categoryId?: number;
  categoryName?: string;
}

interface AppUser {
  userId?: number;
  firstName?: string;
  lastName?: string;
  role?: string;
  email?: string;
}

interface BackendItem {

  lostItemId?: number;
  foundItemId?: number;

  userId?: number;

  itemName?: string;
  description?: string;

  lostDate?: string;
  foundDate?: string;

  lostLocation?: string;
  foundLocation?: string;

  reportDate?: string;
  status?: string;
  imageUrl?: string | null;

  // Supports the Found Item Response DTO
  categoryName?: string;
  finderName?: string;

  // Supports nested Lost Item responses
  category?: Category;
  user?: AppUser;
}

interface ItemDetails {

  id: number;
  type: 'lost' | 'found';

  name: string;
  description: string;
  date: string;
  location: string;
  reportDate: string;
  status: string;

  category: string;
  imageUrl: string | null;

  reportedBy: string;
  reportedByRole: string;
  reportedByUserId: number | null;
}

@Component({
  selector: 'app-item-details',
  standalone: true,

  imports: [
    CommonModule,
    RouterLink
  ],

  templateUrl: './item-details.html',
  styleUrl: './item-details.css'
})
export class ItemDetailsComponent
  implements OnInit {

  item: ItemDetails | null = null;

  currentUserId: number | null = null;

  isLoading = true;
  errorMessage = '';
  imageFailed = false;

  private readonly backendUrl =
    'http://localhost:8080';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    const userId =
      this.authService.getUserId();

    this.currentUserId =
      userId
        ? Number(userId)
        : null;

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
      (type !== 'lost' &&
       type !== 'found') ||
      !id
    ) {

      this.errorMessage =
        'Invalid item details link.';

      this.isLoading = false;

      return;
    }

    this.loadItem(type, id);
  }

  private loadItem(
    type: 'lost' | 'found',
    id: number
  ): void {

    this.isLoading = true;
    this.errorMessage = '';
    this.imageFailed = false;

    const endpoint =
      type === 'lost'
        ? `${this.backendUrl}/api/lost-items/${id}`
        : `${this.backendUrl}/api/found-items/${id}`;

    this.http
      .get<BackendItem>(endpoint)
      .subscribe({

        next: (response) => {

          console.log(
            'Item details received:',
            response
          );

          this.item =
            this.convertBackendItem(
              response,
              type,
              id
            );

          this.isLoading = false;

          this.cdr.detectChanges();
        },

        error: (error) => {

          console.error(
            'Failed to load item details:',
            error
          );

          if (error?.status === 404) {

            this.errorMessage =
              'This item could not be found.';

          } else if (error?.status === 0) {

            this.errorMessage =
              'Unable to connect to the backend. Please check whether Spring Boot is running.';

          } else {

            this.errorMessage =
              'Unable to load the item details.';
          }

          this.isLoading = false;

          this.cdr.detectChanges();
        }
      });
  }

  private convertBackendItem(
    backendItem: BackendItem,
    type: 'lost' | 'found',
    id: number
  ): ItemDetails {

    // Supports both DTO and nested entity responses.
    const categoryName =
      backendItem.categoryName?.trim() ||
      backendItem.category?.categoryName?.trim() ||
      'Other';

    // Supports both DTO and nested entity responses.
    const reporterUserId =
      backendItem.userId ??
      backendItem.user?.userId ??
      null;

    return {

      id,

      type,

      name:
        backendItem.itemName ||
        'Unnamed Item',

      description:
        backendItem.description ||
        'No description was provided.',

      date:
        type === 'lost'
          ? backendItem.lostDate || ''
          : backendItem.foundDate || '',

      location:
        type === 'lost'
          ? backendItem.lostLocation ||
            'Location not provided'
          : backendItem.foundLocation ||
            'Location not provided',

      reportDate:
        backendItem.reportDate || '',

      status:
        backendItem.status ||
        (
          type === 'lost'
            ? 'Lost'
            : 'Available'
        ),

      // Correct category mapping
      category:
        categoryName,

      imageUrl:
        backendItem.imageUrl ||
        null,

      // Hide actual reporter's name from public item details.
      reportedBy:
        'CampusFind User',

      reportedByRole:
        'User',

      reportedByUserId:
        reporterUserId
    };
  }

  getImageUrl(
    imageUrl: string | null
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
      return `${this.backendUrl}${imageUrl}`;
    }

    return `${this.backendUrl}/${imageUrl}`;
  }

  handleImageError(): void {
    this.imageFailed = true;
  }

  goBack(): void {

    if (!this.item) {
      this.router.navigate(['/']);
      return;
    }

    this.router.navigate([
      this.item.type === 'lost'
        ? '/lost-items'
        : '/found-items'
    ]);
  }

  reportFound(): void {

    if (
      !this.item ||
      this.item.type !== 'lost'
    ) {
      return;
    }

    this.router.navigate(
      ['/report-found'],
      {
        queryParams: {
          lostItemId: this.item.id
        }
      }
    );
  }

  shareItem(): void {

    if (
      navigator.share &&
      this.item
    ) {

      navigator.share({

        title: this.item.name,

        text:
          `View this ${this.item.type} item on CampusFind.`,

        url: window.location.href

      }).catch(() => {
        // User closed the share window.
      });

      return;
    }

    navigator.clipboard
      ?.writeText(window.location.href);
  }
}

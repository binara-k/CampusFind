import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface User {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  role: string;
  registrationDate: string;
  status: string;
  profileImageUrl: string | null;
}

export interface FoundItem {
  foundItemId: number;
  itemName: string;
  description: string;
  foundDate: string;
  foundLocation: string;
  reportDate: string;
  status: string;
  imageUrl: string | null;
  categoryName: string;
  finderName: string;
  storageLocation: string | null;
}

export interface LostItem {
  lostItemId: number;
  itemName: string;
  description: string;
  lostDate: string;
  lostLocation: string;
  reportDate: string;
  status: string;
  imageUrl: string | null;
  user?: User;
  category?: {
    categoryId: number;
    categoryName: string;
  };
}

export interface Claim {
  claimId: number;
  claimDate: string;
  proofDescription: string;
  status: string;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string | null;
  finderConfirmed: boolean;
  claimantConfirmed: boolean;
  finderConfirmedAt: string | null;
  claimantConfirmedAt: string | null;
  user: User;
  foundItem: {
    foundItemId: number;
    itemName: string;
    description: string;
    foundDate: string;
    foundLocation: string;
    reportDate: string;
    status: string;
    imageUrl: string | null;
    storageLocation?: string | null;
    user?: User;
  };
}

export interface ClaimRequest {
  proofDescription: string;
  userId: number;
  foundItemId: number;
}

export interface HandoverDetails {
  claimId: number;
  foundItemId: number;
  itemName: string;
  storageLocation: string;
  finderName: string;
  finderEmail: string;
  finderPhone: string;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string;
  status: string;
  finderConfirmed: boolean;
  claimantConfirmed: boolean;
}

export interface Notification {
  notificationId: number;
  message: string;
  notificationType: string;
  createdDate: string;
  isRead: boolean;
  actionUrl: string | null;
}

export interface ReturnRecord {
  returnId: number;
  returnDate: string;
  receiverName: string;
  handoverLocation: string | null;
  remarks: string | null;
  claim: Claim;
}

export interface UnreadCountResponse {
  count: number;
}

export interface MessageResponse {
  message: string;
}

export interface ProfileImageResponse {
  userId: number;
  profileImageUrl: string | null;
  message: string;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {

  private readonly apiUrl = 'http://localhost:8080/api';
  private readonly backendUrl = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  getAllFoundItems(): Observable<FoundItem[]> {
    return this.http.get<FoundItem[]>(
      `${this.apiUrl}/found-items`
    );
  }

  getFoundItemById(id: number): Observable<FoundItem> {
    return this.http.get<FoundItem>(
      `${this.apiUrl}/found-items/${id}`
    );
  }

  getFoundItemsByStatus(status: string): Observable<FoundItem[]> {
    return this.http.get<FoundItem[]>(
      `${this.apiUrl}/found-items/status/${encodeURIComponent(status)}`
    );
  }

  getFoundItemsByUser(userId: number): Observable<FoundItem[]> {
    return this.http.get<FoundItem[]>(
      `${this.apiUrl}/found-items/user/${userId}`
    );
  }

  createFoundItem(request: unknown): Observable<FoundItem> {
    return this.http.post<FoundItem>(
      `${this.apiUrl}/found-items`,
      request
    );
  }

  updateFoundItem(
    foundItemId: number,
    request: unknown
  ): Observable<FoundItem> {
    return this.http.put<FoundItem>(
      `${this.apiUrl}/found-items/${foundItemId}`,
      request
    );
  }

  deleteFoundItem(foundItemId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.apiUrl}/found-items/${foundItemId}`
    );
  }

  uploadFoundItemImage(file: File): Observable<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);

    return this.http.post<{ imageUrl: string }>(
      `${this.apiUrl}/found-items/upload-image`,
      formData
    );
  }

  getAllLostItems(): Observable<LostItem[]> {
    return this.http.get<LostItem[]>(
      `${this.apiUrl}/lost-items`
    );
  }

  getLostItemById(id: number): Observable<LostItem> {
    return this.http.get<LostItem>(
      `${this.apiUrl}/lost-items/${id}`
    );
  }

  getLostItemsByUser(userId: number): Observable<LostItem[]> {
    return this.http.get<LostItem[]>(
      `${this.apiUrl}/lost-items/user/${userId}`
    );
  }

  createLostItem(request: unknown): Observable<LostItem> {
    return this.http.post<LostItem>(
      `${this.apiUrl}/lost-items`,
      request
    );
  }

  updateLostItem(
    lostItemId: number,
    request: unknown
  ): Observable<LostItem> {
    return this.http.put<LostItem>(
      `${this.apiUrl}/lost-items/${lostItemId}`,
      request
    );
  }

  deleteLostItem(lostItemId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.apiUrl}/lost-items/${lostItemId}`
    );
  }

  uploadLostItemImage(file: File): Observable<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);

    return this.http.post<{ imageUrl: string }>(
      `${this.apiUrl}/lost-items/upload-image`,
      formData
    );
  }

  createClaim(request: ClaimRequest): Observable<Claim> {
    return this.http.post<Claim>(
      `${this.apiUrl}/claims`,
      request
    );
  }

  getAllClaims(): Observable<Claim[]> {
    return this.http.get<Claim[]>(
      `${this.apiUrl}/claims`
    );
  }

  getClaimById(claimId: number): Observable<Claim> {
    return this.http.get<Claim>(
      `${this.apiUrl}/claims/${claimId}`
    );
  }

  getClaimsByUser(userId: number): Observable<Claim[]> {
    return this.http.get<Claim[]>(
      `${this.apiUrl}/claims/user/${userId}`
    );
  }

  getClaimsByFoundItem(foundItemId: number): Observable<Claim[]> {
    return this.http.get<Claim[]>(
      `${this.apiUrl}/claims/found-item/${foundItemId}`
    );
  }

  getClaimsByStatus(status: string): Observable<Claim[]> {
    return this.http.get<Claim[]>(
      `${this.apiUrl}/claims/status`,
      {
        params: {
          status
        }
      }
    );
  }

  updateClaimStatus(
    claimId: number,
    status: 'Approved' | 'Rejected'
  ): Observable<Claim> {
    return this.http.put<Claim>(
      `${this.apiUrl}/claims/${claimId}`,
      { status }
    );
  }

  withdrawClaim(claimId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.apiUrl}/claims/${claimId}`
    );
  }

  getHandoverDetails(
    claimId: number,
    userId: number
  ): Observable<HandoverDetails> {
    return this.http.get<HandoverDetails>(
      `${this.apiUrl}/claims/${claimId}/handover-details`,
      {
        params: {
          userId: userId.toString()
        }
      }
    );
  }

  confirmFinderHandover(
    claimId: number,
    userId: number
  ): Observable<Claim> {
    return this.http.put<Claim>(
      `${this.apiUrl}/claims/${claimId}/finder-confirm`,
      null,
      {
        params: {
          userId: userId.toString()
        }
      }
    );
  }

  confirmClaimantReceipt(
    claimId: number,
    userId: number
  ): Observable<Claim> {
    return this.http.put<Claim>(
      `${this.apiUrl}/claims/${claimId}/claimant-confirm`,
      null,
      {
        params: {
          userId: userId.toString()
        }
      }
    );
  }

  getNotificationsByUser(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(
      `${this.apiUrl}/notifications/user/${userId}`
    );
  }

  getLatestNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(
      `${this.apiUrl}/notifications/user/${userId}/latest`
    );
  }

  getUnreadNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(
      `${this.apiUrl}/notifications/user/${userId}/unread`
    );
  }

  getUnreadNotificationCount(
    userId: number
  ): Observable<UnreadCountResponse> {
    return this.http.get<UnreadCountResponse>(
      `${this.apiUrl}/notifications/user/${userId}/unread-count`
    );
  }

  markNotificationAsRead(
    notificationId: number
  ): Observable<Notification> {
    return this.http.put<Notification>(
      `${this.apiUrl}/notifications/${notificationId}/read`,
      {}
    );
  }

  markAllNotificationsAsRead(
    userId: number
  ): Observable<MessageResponse> {
    return this.http.put<MessageResponse>(
      `${this.apiUrl}/notifications/user/${userId}/read-all`,
      {}
    );
  }

  deleteNotification(
    notificationId: number
  ): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.apiUrl}/notifications/${notificationId}`
    );
  }

  deleteAllNotifications(
    userId: number
  ): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.apiUrl}/notifications/user/${userId}`
    );
  }

  getUserById(userId: number): Observable<User> {
    return this.http.get<User>(
      `${this.apiUrl}/users/${userId}`
    );
  }

  updateProfile(
    userId: number,
    request: UpdateProfileRequest
  ): Observable<User> {
    return this.http.put<User>(
      `${this.apiUrl}/users/${userId}/profile`,
      request
    );
  }

  changePassword(
    userId: number,
    request: ChangePasswordRequest
  ): Observable<MessageResponse> {
    return this.http.put<MessageResponse>(
      `${this.apiUrl}/users/${userId}/password`,
      request
    );
  }

  uploadProfileImage(
    userId: number,
    file: File
  ): Observable<ProfileImageResponse> {
    const formData = new FormData();
    formData.append('image', file);

    return this.http.post<ProfileImageResponse>(
      `${this.apiUrl}/users/${userId}/profile-image`,
      formData
    );
  }

  removeProfileImage(
    userId: number
  ): Observable<ProfileImageResponse> {
    return this.http.delete<ProfileImageResponse>(
      `${this.apiUrl}/users/${userId}/profile-image`
    );
  }

  deactivateAccount(userId: number): Observable<User> {
    return this.http.put<User>(
      `${this.apiUrl}/users/${userId}/deactivate`,
      {}
    );
  }

  getAllReturnRecords(): Observable<ReturnRecord[]> {
    return this.http.get<ReturnRecord[]>(
      `${this.apiUrl}/return-records`
    );
  }

  getReturnRecordByClaimId(
    claimId: number
  ): Observable<ReturnRecord> {
    return this.http.get<ReturnRecord>(
      `${this.apiUrl}/return-records/claim/${claimId}`
    );
  }

  getLoggedInUser(): User | null {
    const storedUser =
      localStorage.getItem('loggedInUser') ??
      sessionStorage.getItem('loggedInUser');

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      return null;
    }
  }

  saveLoggedInUser(user: User): void {
    localStorage.setItem(
      'loggedInUser',
      JSON.stringify(user)
    );
  }

  clearLoggedInUser(): void {
    localStorage.removeItem('loggedInUser');
    sessionStorage.removeItem('loggedInUser');
  }

  getImageUrl(imageUrl: string | null | undefined): string {
    if (!imageUrl) {
      return 'assets/images/photo.png';
    }

    if (
      imageUrl.startsWith('http://') ||
      imageUrl.startsWith('https://')
    ) {
      return imageUrl;
    }

    return `${this.backendUrl}${imageUrl}`;
  }
}
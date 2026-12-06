import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  BehaviorSubject,
  Observable,
  tap
} from 'rxjs';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoggedInUser {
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

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  readonly suspendedAccountMessage =
    'Your account has been suspended by an administrator. You cannot submit reports or claims at this time. Please contact the CampusFind administrator for assistance.';

  readonly inactiveAccountMessage =
    'Your account is inactive. Please reactivate your account or contact the CampusFind administrator.';

  private readonly apiUrl =
    'http://localhost:8080/api/users';

  private readonly storageKey =
    'loggedInUser';

  private readonly currentUserSubject =
    new BehaviorSubject<LoggedInUser | null>(
      this.getStoredUser()
    );

  readonly currentUser$ =
    this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient
  ) {}

  register(
    request: RegisterRequest
  ): Observable<LoggedInUser> {

    return this.http.post<LoggedInUser>(
      `${this.apiUrl}/register`,
      request
    );
  }

  login(
    request: LoginRequest
  ): Observable<LoggedInUser> {

    return this.http
      .post<LoggedInUser>(
        `${this.apiUrl}/login`,
        request
      )
      .pipe(
        tap(user => {

          this.saveUser(
            user,
            true
          );
        })
      );
  }

  refreshCurrentUser():
    Observable<LoggedInUser> {

    const userId =
      this.getUserId();

    if (!userId) {
      throw new Error(
        'No logged-in user is available.'
      );
    }

    return this.http
      .get<LoggedInUser>(
        `${this.apiUrl}/${userId}`
      )
      .pipe(
        tap(user => {
          this.updateCurrentUser(user);
        })
      );
  }

  saveUser(
    user: LoggedInUser,
    rememberMe = true
  ): void {

    localStorage.removeItem(
      this.storageKey
    );

    sessionStorage.removeItem(
      this.storageKey
    );

    const userText =
      JSON.stringify(user);

    if (rememberMe) {

      localStorage.setItem(
        this.storageKey,
        userText
      );

    } else {

      sessionStorage.setItem(
        this.storageKey,
        userText
      );
    }

    this.currentUserSubject.next(
      user
    );
  }

  updateCurrentUser(
    updatedUser: LoggedInUser
  ): void {

    const rememberMe =
      localStorage.getItem(
        this.storageKey
      ) !== null;

    this.saveUser(
      updatedUser,
      rememberMe
    );
  }

  logout(): void {

    localStorage.removeItem(
      this.storageKey
    );

    sessionStorage.removeItem(
      this.storageKey
    );

    this.currentUserSubject.next(
      null
    );
  }

  getCurrentUser():
    LoggedInUser | null {

    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {

    return (
      this.getCurrentUser()
      !== null
    );
  }

  getInitials(): string {

    const user =
      this.getCurrentUser();

    if (!user) {
      return '';
    }

    const firstInitial =
      user.firstName
        ?.charAt(0) ?? '';

    const lastInitial =
      user.lastName
        ?.charAt(0) ?? '';

    return (
      firstInitial
      +
      lastInitial
    ).toUpperCase();
  }

  getFullName(): string {

    const user =
      this.getCurrentUser();

    if (!user) {
      return '';
    }

    return (
      `${user.firstName} ${user.lastName}`
    ).trim();
  }

  getUserId():
    number | null {

    return (
      this.getCurrentUser()
        ?.userId ?? null
    );
  }

  getUserRole(): string {

    return (
      this.getCurrentUser()
        ?.role ?? ''
    );
  }

  getProfileImageUrl():
    string | null {

    return (
      this.getCurrentUser()
        ?.profileImageUrl ?? null
    );
  }

  getBackendErrorMessage(
    error: any
  ): string {

    const responseBody =
      error?.error;

    if (
      responseBody &&
      typeof responseBody === 'object'
    ) {

      if (
        typeof responseBody.message ===
        'string'
      ) {
        return responseBody.message;
      }

      if (
        typeof responseBody.error ===
        'string'
      ) {
        return responseBody.error;
      }
    }

    if (
      typeof responseBody === 'string'
    ) {

      const trimmedBody =
        responseBody.trim();

      if (!trimmedBody) {
        return '';
      }

      try {

        const parsedBody =
          JSON.parse(trimmedBody);

        if (
          typeof parsedBody?.message ===
          'string'
        ) {
          return parsedBody.message;
        }

        if (
          typeof parsedBody?.error ===
          'string'
        ) {
          return parsedBody.error;
        }

      } catch {
        return trimmedBody;
      }
    }

    if (
      typeof error?.message === 'string'
    ) {
      return error.message;
    }

    return '';
  }

  isSuspendedAccountError(
    error: any
  ): boolean {

    return this
      .getBackendErrorMessage(error)
      .toLowerCase()
      .includes('suspended');
  }

  isInactiveAccountError(
    error: any
  ): boolean {

    const message =
      this.getBackendErrorMessage(error)
        .toLowerCase();

    return (
      message.includes(
        'account is inactive'
      ) ||
      message.includes(
        'reactivate your account'
      )
    );
  }

  private getStoredUser():
    LoggedInUser | null {

    const savedUser =
      localStorage.getItem(
        this.storageKey
      )
      ??
      sessionStorage.getItem(
        this.storageKey
      );

    if (!savedUser) {
      return null;
    }

    try {

      const parsedUser =
        JSON.parse(
          savedUser
        ) as LoggedInUser;

      if (!parsedUser.userId) {

        this.clearStoredUser();

        return null;
      }

      if (
        parsedUser.profileImageUrl
        === undefined
      ) {
        parsedUser.profileImageUrl =
          null;
      }

      return parsedUser;

    } catch {

      this.clearStoredUser();

      return null;
    }
  }

  private clearStoredUser(): void {

    localStorage.removeItem(
      this.storageKey
    );

    sessionStorage.removeItem(
      this.storageKey
    );
  }
}

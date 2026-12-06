
import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  AuthService,
  LoginRequest
} from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {

  loginForm: FormGroup;

  showPassword = false;
  submitted = false;
  isLoading = false;

  errorMessage = '';
  successMessage = '';

  loginReason = '';
  returnUrl = '';

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    this.loginForm = this.formBuilder.group({
      email: [
        '',
        [
          Validators.required,
          Validators.email
        ]
      ],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(6)
        ]
      ],
      rememberMe: [
        false
      ]
    });
  }

  ngOnInit(): void {

    const registered =
      this.activatedRoute.snapshot
        .queryParamMap
        .get('registered');

    this.loginReason =
      this.activatedRoute.snapshot
        .queryParamMap
        .get('reason') || '';

    this.returnUrl =
      this.activatedRoute.snapshot
        .queryParamMap
        .get('returnUrl') || '';

    if (registered === 'true') {
      this.successMessage =
        'Welcome to CampusFind! Your account was created successfully. Please sign in.';
    }

    if (this.loginReason === 'report-lost') {
      this.errorMessage =
        'Please sign in before reporting a lost item.';
    }

    if (this.loginReason === 'report-found') {
      this.errorMessage =
        'Please sign in before reporting a found item.';
    }

    if (this.loginReason === 'claim') {
      this.errorMessage =
        'Please sign in before submitting a claim.';
    }

    if (this.loginReason === 'profile') {
      this.errorMessage =
        'Please sign in to view your profile.';
    }

    if (this.loginReason === 'notifications') {
      this.errorMessage =
        'Please sign in to view your notifications.';
    }
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }

  get showBackHomeButton(): boolean {
    return [
      'report-lost',
      'report-found',
      'claim',
      'profile',
      'notifications'
    ].includes(this.loginReason);
  }

  togglePassword(): void {
    this.showPassword =
      !this.showPassword;
  }

  onSubmit(): void {

    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const loginRequest: LoginRequest = {
      email:
        this.loginForm.value.email
          .trim()
          .toLowerCase(),
      password:
        this.loginForm.value.password
    };

    const rememberMe =
      Boolean(
        this.loginForm.value.rememberMe
      );

    this.isLoading = true;

    this.authService
      .login(loginRequest)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (user) => {

          this.authService.saveUser(
            user,
            rememberMe
          );

          this.navigateAfterLogin(
            user.firstName
          );
        },

        error: (error) => {

          console.error(
            'Login failed:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(error);

          this.cdr.detectChanges();
        }
      });
  }

  private navigateAfterLogin(
    firstName?: string
  ): void {

    if (
      this.returnUrl &&
      this.returnUrl.startsWith('/')
    ) {
      this.router.navigateByUrl(
        this.returnUrl
      );

      return;
    }

    if (
      this.loginReason ===
      'report-lost'
    ) {
      this.router.navigate([
        '/report-lost'
      ]);

      return;
    }

    if (
      this.loginReason ===
      'report-found'
    ) {
      this.router.navigate([
        '/report-found'
      ]);

      return;
    }

    if (
      this.loginReason ===
      'profile'
    ) {
      this.router.navigate([
        '/profile'
      ]);

      return;
    }

    this.router.navigate(
      ['/'],
      {
        queryParams: {
          welcome:
            firstName || 'User'
        }
      }
    );
  }

  private getErrorMessage(
    error: any
  ): string {

    if (error?.status === 0) {
      return 'Unable to connect to the backend. Please check whether Spring Boot is running.';
    }

    if (error?.status === 400) {

      if (error?.error?.message) {
        return error.error.message;
      }

      return 'Invalid email or password.';
    }

    if (error?.status === 401) {
      return 'Invalid email or password.';
    }

    if (error?.status === 403) {
      return 'This account is not active.';
    }

    if (error?.error?.message) {
      return error.error.message;
    }

    if (
      typeof error?.error ===
      'string'
    ) {
      return error.error;
    }

    return 'Unable to sign in. Please try again.';
  }
}

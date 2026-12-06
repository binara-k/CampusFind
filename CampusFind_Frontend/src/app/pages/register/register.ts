import {
  Component
} from '@angular/core';

import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  finalize
} from 'rxjs';

import {
  AuthService,
  RegisterRequest
} from '../../services/auth';

@Component({
  selector: 'app-register',
  standalone: true,

  imports: [
    ReactiveFormsModule,
    RouterLink
  ],

  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class RegisterComponent {

  registerForm: FormGroup;

  showPassword = false;
  showConfirmPassword = false;

  showRoleDropdown = false;
  selectedRole = 'Student';

  submitted = false;
  isLoading = false;
  errorMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {

    this.registerForm =
      this.formBuilder.group(
        {
          firstName: [
            '',
            [
              Validators.required,
              Validators.minLength(2),
              Validators.maxLength(50)
            ]
          ],

          lastName: [
            '',
            [
              Validators.required,
              Validators.minLength(2),
              Validators.maxLength(50)
            ]
          ],

          email: [
            '',
            [
              Validators.required,
              Validators.email,
              Validators.maxLength(100)
            ]
          ],

          phoneNumber: [
            '',
            [
              Validators.required,
              Validators.pattern(
                /^[0-9+\-\s]{9,15}$/
              )
            ]
          ],

          role: [
            'Student',
            Validators.required
          ],

          password: [
           '',
           [
            Validators.required,
            Validators.minLength(8),
            Validators.maxLength(64),
            Validators.pattern(
              /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/
            )
           ]
          ],

          confirmPassword: [
            '',
            Validators.required
          ],

          acceptTerms: [
            false,
            Validators.requiredTrue
          ]
        },
        {
          validators:
            this.passwordMatchValidator()
        }
      );
  }

  get firstName():
    AbstractControl | null {

    return this.registerForm.get(
      'firstName'
    );
  }

  get lastName():
    AbstractControl | null {

    return this.registerForm.get(
      'lastName'
    );
  }

  get email():
    AbstractControl | null {

    return this.registerForm.get(
      'email'
    );
  }

  get phoneNumber():
    AbstractControl | null {

    return this.registerForm.get(
      'phoneNumber'
    );
  }

  get role():
    AbstractControl | null {

    return this.registerForm.get(
      'role'
    );
  }

  get password():
    AbstractControl | null {

    return this.registerForm.get(
      'password'
    );
  }

  get confirmPassword():
    AbstractControl | null {

    return this.registerForm.get(
      'confirmPassword'
    );
  }

  get acceptTerms():
    AbstractControl | null {

    return this.registerForm.get(
      'acceptTerms'
    );
  }

  togglePassword(): void {
    this.showPassword =
      !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword =
      !this.showConfirmPassword;
  }

  toggleRoleDropdown(): void {
    this.showRoleDropdown =
      !this.showRoleDropdown;
  }

  selectRole(
    role: string
  ): void {

    this.selectedRole = role;

    this.registerForm.patchValue({
      role
    });

    this.registerForm
      .get('role')
      ?.markAsTouched();

    this.showRoleDropdown = false;
  }

  onSubmit(): void {

    this.submitted = true;
    this.errorMessage = '';

    if (this.registerForm.invalid) {
      this.registerForm
        .markAllAsTouched();

      return;
    }

    const formValue =
      this.registerForm.value;

    const registerRequest:
      RegisterRequest = {

      firstName:
        formValue.firstName.trim(),

      lastName:
        formValue.lastName.trim(),

      email:
        formValue.email
          .trim()
          .toLowerCase(),

      phoneNumber:
        formValue.phoneNumber.trim(),

      password:
        formValue.password,

      role:
        formValue.role
    };

    this.isLoading = true;

    this.authService
      .register(registerRequest)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({
        next: (registeredUser) => {
          console.log(
            'Registered user:',
            registeredUser
          );

          this.router.navigate(
            ['/login'],
            {
              queryParams: {
                registered: 'true'
              }
            }
          );
        },

        error: (error) => {
          console.error(
            'Registration failed:',
            error
          );

          this.errorMessage =
            this.getErrorMessage(error);
        }
      });
  }

  private getErrorMessage(
    error: any
  ): string {

    if (error?.status === 0) {
      return 'Unable to connect to the backend. Please check whether Spring Boot is running.';
    }

    if (error?.error?.message) {
      return error.error.message;
    }

    if (
      typeof error?.error === 'string'
    ) {
      return error.error;
    }

    return 'Unable to create your account. Please try again.';
  }

  private passwordMatchValidator():
    ValidatorFn {

    return (
      formGroup: AbstractControl
    ): ValidationErrors | null => {

      const password =
        formGroup.get(
          'password'
        )?.value;

      const confirmPassword =
        formGroup.get(
          'confirmPassword'
        )?.value;

      if (
        !password ||
        !confirmPassword
      ) {
        return null;
      }

      return password ===
        confirmPassword
        ? null
        : {
            passwordMismatch: true
          };
    };
  }
}

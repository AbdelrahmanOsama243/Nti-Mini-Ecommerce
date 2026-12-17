import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  loading = false;
  error = '';
  fieldErrors: { field: string; message: string }[] = [];
  showPassword = signal(false);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
  });

  togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.loading) {
      return;
    }
    this.loading = true;
    this.error = '';
    this.fieldErrors = [];

    const raw = this.form.getRawValue();
    this.auth.register({
      name: (raw.name ?? '').trim(),
      email: (raw.email ?? '').trim(),
      password: raw.password ?? '',
    }).pipe(
      finalize(() => {
        this.loading = false;
      }),
    ).subscribe({
      next: () => {
        this.router.navigate(['/cart']);
      },
      error: (err) => {
        const apiError = err.error;
        if (apiError?.errors && Array.isArray(apiError.errors)) {
          this.fieldErrors = apiError.errors;
        } else {
          this.error = apiError?.message || 'Register failed';
        }
      },
    });
  }
}

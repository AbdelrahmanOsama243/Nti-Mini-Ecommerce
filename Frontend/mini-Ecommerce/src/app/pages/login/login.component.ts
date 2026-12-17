import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  loading = false;
  error = '';
  fieldErrors: { field: string; message: string }[] = [];
  showPassword = signal(false);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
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
    this.auth.login({
      email: (raw.email ?? '').trim(),
      password: raw.password ?? '',
    }).pipe(
      finalize(() => {
        this.loading = false;
      }),
    ).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const safeReturn = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
          ? returnUrl
          : null;
        if (safeReturn && !safeReturn.startsWith('/login') && !safeReturn.startsWith('/register')) {
          this.router.navigateByUrl(safeReturn);
        } else if (this.auth.role() === 'admin') {
          this.router.navigate(['/admin/dashboard']);
        } else {
          this.router.navigate(['/cart']);
        }
      },
      error: (err) => {
        const apiError = err.error;
        if (apiError?.errors && Array.isArray(apiError.errors)) {
          this.fieldErrors = apiError.errors;
        } else {
          this.error = apiError?.message || 'Login failed';
        }
      },
    });
  }
}

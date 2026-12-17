import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MainCategoryService } from '../../services/main-category.service';
import { CreateMainCategory } from '../../models/category.model';

@Component({
  selector: 'app-admin-add-main-category',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-add-main-category.component.html',
  styleUrl: './admin-add-main-category.component.css'
})
export class AdminAddMainCategoryComponent {
  private readonly fb = inject(FormBuilder);
  private readonly mainCategoryService = inject(MainCategoryService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const payload: CreateMainCategory = {
      name: (this.form.get('name')?.value ?? '').trim(),
    };

    this.mainCategoryService.createMainCategory(payload).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/admin/categories']);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to create main category.');
        this.loading.set(false);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/categories']);
  }
}

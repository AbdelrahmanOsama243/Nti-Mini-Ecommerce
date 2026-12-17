import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MainCategoryService } from '../../services/main-category.service';
import { MainCategory, UpdateMainCategory } from '../../models/category.model';

@Component({
  selector: 'app-admin-edit-main-category',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-edit-main-category.component.html',
  styleUrl: './admin-edit-main-category.component.css'
})
export class AdminEditMainCategoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly mainCategoryService = inject(MainCategoryService);

  loading = signal(false);
  error = signal<string | null>(null);
  saving = signal(false);

  category = signal<MainCategory | null>(null);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    const categoryId = this.route.snapshot.paramMap.get('id');
    if (categoryId) {
      this.loadCategory(categoryId);
    }
  }

  loadCategory(categoryId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.mainCategoryService.getAdminById(categoryId).subscribe({
      next: (res) => {
        const category = res.data;
        if (category) {
          this.category.set(category);
          this.form.patchValue({ name: category.name });
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load category.');
        this.loading.set(false);
      },
    });
  }

  updateCategory(): void {
    if (this.form.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const payload: UpdateMainCategory = {
      name: this.form.get('name')?.value!.trim(),
    };
    const categoryId = this.category()!._id;

    this.mainCategoryService.updateMainCategory(categoryId, payload).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.category.set(updated);
          this.form.patchValue({ name: updated.name });
        }
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update category.');
        this.saving.set(false);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/categories']);
  }
}

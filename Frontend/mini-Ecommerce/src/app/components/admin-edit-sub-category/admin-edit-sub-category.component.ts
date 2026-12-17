import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SubCategoryService } from '../../services/sub-category.service';
import { SubCategory, UpdateSubCategory } from '../../models/category.model';
import { MainCategoryService } from '../../services/main-category.service';
import { MainCategory } from '../../models/category.model';

@Component({
  selector: 'app-admin-edit-sub-category',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-edit-sub-category.component.html',
  styleUrl: './admin-edit-sub-category.component.css'
})
export class AdminEditSubCategoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly subCategoryService = inject(SubCategoryService);
  private readonly mainCategoryService = inject(MainCategoryService);

  loading = signal(false);
  error = signal<string | null>(null);
  saving = signal(false);

  subCategory = signal<SubCategory | null>(null);
  mainCategories = signal<MainCategory[]>([]);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    this.mainCategoryService.getAllForSelection().subscribe({
      next: (categories) => this.mainCategories.set(categories),
      error: (err) => this.error.set(err.error?.message || 'Failed to load main categories.'),
    });
    const subCategoryId = this.route.snapshot.paramMap.get('id');
    if (subCategoryId) {
      this.loadSubCategory(subCategoryId);
    }
  }

  loadSubCategory(subCategoryId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.subCategoryService.getAdminById(subCategoryId).subscribe({
      next: (res) => {
        const subCategory = res.data;
        if (subCategory) {
          this.subCategory.set(subCategory);
          this.form.patchValue({
            name: subCategory.name,
          });
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load sub category.');
        this.loading.set(false);
      },
    });
  }

  updateSubCategory(): void {
    if (this.form.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const payload: UpdateSubCategory = {
      name: this.form.get('name')?.value!.trim(),
    };
    const subCategoryId = this.subCategory()!._id;

    this.subCategoryService.updateSubCategory(subCategoryId, payload).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.subCategory.set(updated);
          this.form.patchValue({
            name: updated.name,
          });
        }

        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update sub category.');
        this.saving.set(false);
      },
    });
  }

  mainCategoryName(): string {
    const ref = this.subCategory()?.maincategory as unknown;
    if (ref && typeof ref === 'object' && 'name' in ref) return String((ref as { name: unknown }).name);
    return this.mainCategories().find((category) => category._id === ref)?.name ?? 'Category unavailable';
  }

  goBack(): void {
    this.router.navigate(['/admin/sub-categories']);
  }
}

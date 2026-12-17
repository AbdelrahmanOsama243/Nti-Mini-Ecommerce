import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SubCategoryService } from '../../services/sub-category.service';
import { CreateSubCategory, MainCategory } from '../../models/category.model';
import { MainCategoryService } from '../../services/main-category.service';

@Component({
  selector: 'app-admin-add-sub-category',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-add-sub-category.component.html',
  styleUrl: './admin-add-sub-category.component.css'
})
export class AdminAddSubCategoryComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly subCategoryService = inject(SubCategoryService);
  private readonly mainCategoryService = inject(MainCategoryService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  categories = signal<MainCategory[]>([]);
  selectedMainCategoryIds = signal<string[]>([]);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    this.mainCategoryService.getAllForSelection().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (err) => this.error.set(err.error?.message || 'Could not load main categories.'),
    });
  }

  submit(): void {
    if (this.form.invalid || this.loading() || this.selectedMainCategoryIds().length === 0) {
      this.form.markAllAsTouched();
      if (this.selectedMainCategoryIds().length === 0) this.error.set('Select at least one main category.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const payload: CreateSubCategory = {
      name: (this.form.get('name')?.value ?? '').trim(),
      mainCategoryIds: this.selectedMainCategoryIds(),
    };

    this.subCategoryService.createSubCategory(payload).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/admin/sub-categories']);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to create sub category.');
        this.loading.set(false);
      },
    });
  }

  toggleMainCategory(id: string): void {
    this.selectedMainCategoryIds.update((ids) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
    this.error.set(null);
  }

  isSelected(id: string): boolean {
    return this.selectedMainCategoryIds().includes(id);
  }

  goBack(): void {
    this.router.navigate(['/admin/sub-categories']);
  }
}

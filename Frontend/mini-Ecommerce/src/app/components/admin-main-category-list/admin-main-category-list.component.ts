import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MainCategoryService } from '../../services/main-category.service';
import { MainCategory } from '../../models/category.model';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-admin-main-category-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './admin-main-category-list.component.html',
  styleUrl: './admin-main-category-list.component.css'
})
export class AdminMainCategoryListComponent {
  private readonly mainCategoryService = inject(MainCategoryService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  categories = signal<MainCategory[]>([]);
  page = signal(1);
  totalPages = signal(0);
  total = signal(0);
  pendingDeleteId = signal<string | null>(null);

  toggling = signal<Set<string>>(new Set());
  deleting = signal<Set<string>>(new Set());

  constructor() {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.error.set(null);
    this.mainCategoryService.getAdminAll(this.page(), 20).subscribe({
      next: (res) => {
        this.categories.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load main categories.');
        this.loading.set(false);
      },
    });
  }

  goToAddCategory(): void {
    this.router.navigate(['/admin/categories/add']);
  }

  goToEditCategory(categoryId: string): void {
    this.router.navigate(['/admin/categories', categoryId, 'edit']);
  }

  toggleVisibility(category: MainCategory): void {
    if (this.toggling().has(category._id)) {
      return;
    }
    this.toggling.set(new Set(this.toggling()).add(category._id));
    this.error.set(null);

    this.mainCategoryService.toggleMainCategoryVisibility(category._id).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.categories.update((list) =>
            list.map((c) => (c._id === category._id ? updated : c)),
          );
        }
        this.toggling.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update visibility.');
        this.toggling.set(new Set());
      },
    });
  }

  deleteCategory(categoryId: string): void {
    if (!this.deleting().has(categoryId)) this.pendingDeleteId.set(categoryId);
  }

  confirmDelete(): void {
    const categoryId = this.pendingDeleteId();
    if (!categoryId || this.deleting().has(categoryId)) return;
    this.pendingDeleteId.set(null);
    this.deleting.set(new Set(this.deleting()).add(categoryId));
    this.error.set(null);

    this.mainCategoryService.deleteMainCategory(categoryId).subscribe({
      next: () => {
        this.categories.update((list) => list.filter((c) => c._id !== categoryId));
        this.deleting.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to delete main category.');
        this.deleting.set(new Set());
      },
    });
  }

  cancelDelete(): void { this.pendingDeleteId.set(null); }
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.loadCategories();
  }

  isToggling(categoryId: string): boolean {
    return this.toggling().has(categoryId);
  }

  isDeleting(categoryId: string): boolean {
    return this.deleting().has(categoryId);
  }
}

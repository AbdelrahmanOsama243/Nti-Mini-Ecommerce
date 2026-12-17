import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SubCategoryService } from '../../services/sub-category.service';
import { SubCategory } from '../../models/category.model';
import { MainCategoryService } from '../../services/main-category.service';
import { MainCategory } from '../../models/category.model';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-admin-sub-category-list',
  imports: [ConfirmationDialogComponent],
  templateUrl: './admin-sub-category-list.component.html',
  styleUrl: './admin-sub-category-list.component.css'
})
export class AdminSubCategoryListComponent {
  private readonly subCategoryService = inject(SubCategoryService);
  private readonly mainCategoryService = inject(MainCategoryService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  subCategories = signal<SubCategory[]>([]);
  mainCategories = signal<MainCategory[]>([]);
  selectedMainCategoryId = signal('');
  page = signal(1);
  total = signal(0);
  totalPages = signal(0);
  pendingDeleteId = signal<string | null>(null);

  toggling = signal<Set<string>>(new Set());
  deleting = signal<Set<string>>(new Set());

  constructor() {
    this.mainCategoryService.getAllForSelection().subscribe({
      next: (categories) => this.mainCategories.set(categories),
      error: (err) => this.error.set(err.error?.message || 'Could not load main categories.'),
    });
    this.loadSubCategories();
  }

  loadSubCategories(): void {
    this.loading.set(true);
    this.error.set(null);
    this.subCategoryService.getAdminAll(this.selectedMainCategoryId() || undefined, this.page(), 20).subscribe({
      next: (res) => {
        this.subCategories.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load sub categories.');
        this.loading.set(false);
      },
    });
  }

  setMainCategory(id: string): void {
    this.selectedMainCategoryId.set(id);
    this.page.set(1);
    this.loadSubCategories();
  }
  mainCategoryName(subCategory: SubCategory): string {
    const ref = subCategory.maincategory as unknown;
    if (ref && typeof ref === 'object' && 'name' in ref) return String((ref as { name: unknown }).name);
    return this.mainCategories().find((category) => category._id === ref)?.name ?? 'Category unavailable';
  }
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.loadSubCategories();
  }

  goToAddSubCategory(): void {
    this.router.navigate(['/admin/sub-categories/add']);
  }

  goToEditSubCategory(subCategoryId: string): void {
    this.router.navigate(['/admin/sub-categories', subCategoryId, 'edit']);
  }

  toggleVisibility(subCategory: SubCategory): void {
    if (this.toggling().has(subCategory._id)) {
      return;
    }
    this.toggling.set(new Set(this.toggling()).add(subCategory._id));
    this.error.set(null);

    this.subCategoryService.toggleSubCategoryVisibility(subCategory._id).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.subCategories.update((list) =>
            list.map((s) => (s._id === subCategory._id ? updated : s)),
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

  deleteSubCategory(subCategoryId: string): void {
    if (this.deleting().has(subCategoryId)) {
      return;
    }
    this.pendingDeleteId.set(subCategoryId);
  }

  confirmDelete(): void {
    const subCategoryId = this.pendingDeleteId();
    if (!subCategoryId || this.deleting().has(subCategoryId)) return;
    this.pendingDeleteId.set(null);
    this.deleting.set(new Set(this.deleting()).add(subCategoryId));
    this.error.set(null);

    this.subCategoryService.deleteSubCategory(subCategoryId).subscribe({
      next: () => {
        this.subCategories.update((list) => list.filter((s) => s._id !== subCategoryId));
        this.deleting.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to delete sub category.');
        this.deleting.set(new Set());
      },
    });
  }

  cancelDelete(): void { this.pendingDeleteId.set(null); }

  isToggling(subCategoryId: string): boolean {
    return this.toggling().has(subCategoryId);
  }

  isDeleting(subCategoryId: string): boolean {
    return this.deleting().has(subCategoryId);
  }
}

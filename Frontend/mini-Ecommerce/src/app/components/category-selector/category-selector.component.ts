import { Component, computed, inject, model, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MainCategoryService } from '../../services/main-category.service';
import { SubCategoryService } from '../../services/sub-category.service';
import { MainCategory, SubCategory } from '../../models/category.model';
import { ProductCategory } from '../../models/product.model';

@Component({
  selector: 'app-category-selector',
  imports: [],
  templateUrl: './category-selector.component.html',
  styleUrl: './category-selector.component.css',
})
export class CategorySelectorComponent {
  private readonly mainCategoryService = inject(MainCategoryService);
  private readonly subCategoryService = inject(SubCategoryService);

  /** Two-way bound list of ProductCategory pairs (mainCategory + subCategory). */
  readonly selected = model<ProductCategory[]>([]);

  loading = signal(true);
  error = signal<string | null>(null);
  searchText = signal('');
  mainCategories = signal<MainCategory[]>([]);
  subCategories = signal<SubCategory[]>([]);
  selectedMainIds = signal<Set<string>>(new Set());

  activeMainCategories = computed(() =>
    this.mainCategories().filter((c) => !c.isDeleted && c.isVisible !== false),
  );

  activeSubCategories = computed(() =>
    this.subCategories().filter((c) => !c.isDeleted && c.isVisible !== false),
  );

  filteredMainCategories = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    if (!term) {
      return this.activeMainCategories();
    }
    return this.activeMainCategories().filter((c) => c.name.toLowerCase().includes(term));
  });

  selectedMainCategories = computed(() => {
    const ids = new Set(this.selectedMainIds());
    for (const assignment of this.selected()) {
      ids.add(assignment.mainCategory);
    }
    return this.mainCategories().filter((c) => ids.has(c._id));
  });

  constructor() {
    this.loadCategories();
  }

  private loadCategories(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      mains: this.mainCategoryService.getAllForSelection(),
      subs: this.subCategoryService.getAllForSelection(),
    }).subscribe({
      next: ({ mains, subs }) => {
        this.mainCategories.set(mains);
        this.subCategories.set(subs);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load categories.');
        this.loading.set(false);
      },
    });
  }

  retry(): void {
    this.loadCategories();
  }

  onSearchInput(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  isMainSelected(mainId: string): boolean {
    return (
      this.selectedMainIds().has(mainId) ||
      this.selected().some((c) => c.mainCategory === mainId)
    );
  }

  toggleMain(mainId: string): void {
    if (this.isMainSelected(mainId)) {
      this.removeMain(mainId);
      return;
    }
    const next = new Set(this.selectedMainIds());
    next.add(mainId);
    this.selectedMainIds.set(next);
  }

  removeMain(mainId: string): void {
    const next = new Set(this.selectedMainIds());
    next.delete(mainId);
    this.selectedMainIds.set(next);
    this.selected.update((list) => list.filter((c) => c.mainCategory !== mainId));
  }

  subCategoriesForMain(main: MainCategory): SubCategory[] {
    const raw = Array.isArray(main.subcategories) ? main.subcategories : [];
    const linkedIds = raw.map((entry) => (typeof entry === 'string' ? entry : entry._id));
    return this.activeSubCategories().filter((sub) => {
      if (linkedIds.length > 0) {
        return linkedIds.includes(sub._id);
      }
      const parent = sub.maincategory as unknown as string | { _id: string } | undefined;
      const parentId = typeof parent === 'string' ? parent : parent?._id;
      return parentId === main._id;
    });
  }

  isSubSelected(mainId: string, subId: string): boolean {
    return this.selected().some((c) => c.mainCategory === mainId && c.subCategory === subId);
  }

  toggleSub(mainId: string, subId: string): void {
    if (this.isSubSelected(mainId, subId)) {
      this.removeAssignment(mainId, subId);
      return;
    }
    this.selected.update((list) => [...list, { mainCategory: mainId, subCategory: subId }]);
  }

  removeAssignment(mainId: string, subId: string): void {
    this.selected.update((list) =>
      list.filter((c) => !(c.mainCategory === mainId && c.subCategory === subId)),
    );
  }

  removeAssignmentAt(index: number): void {
    this.selected.update((list) => list.filter((_, i) => i !== index));
  }

  mainName(mainId: string): string {
    const found = this.mainCategories().find((c) => c._id === mainId);
    return found ? found.name : mainId;
  }

  subName(subId: string): string {
    const found = this.subCategories().find((c) => c._id === subId);
    return found ? found.name : subId;
  }
}

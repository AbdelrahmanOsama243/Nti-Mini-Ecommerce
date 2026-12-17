import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MainCategory, SubCategory } from '../../models/category.model';
import { Product, Season } from '../../models/product.model';
import { MainCategoryService } from '../../services/main-category.service';
import { SubCategoryService } from '../../services/sub-category.service';
import { ProductService } from '../../services/product.service';
import { ProductCardComponent } from '../../components/product-card/product-card.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-product-catalog',
  imports: [ProductCardComponent, RouterLink],
  templateUrl: './product-catalog.component.html',
  styleUrl: './product-catalog.component.css',
})
export class ProductCatalogComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(MainCategoryService);
  private readonly subCategoryService = inject(SubCategoryService);
  private requestId = 0;

  products = signal<Product[]>([]);
  categories = signal<MainCategory[]>([]);
  subCategories = signal<SubCategory[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  page = signal(1);
  total = signal(0);
  totalPages = signal(0);
  searchText = signal('');
  appliedSearch = signal('');
  mainCategory = signal('');
  subCategory = signal('');
  season = signal('');
  isNew = signal(false);
  isBestSeller = signal(false);
  readonly seasons: Season[] = ['spring', 'summer', 'autumn', 'winter', 'all_seasons'];

  ngOnInit(): void {
    this.categoryService.getAll(1, 100).subscribe({
      next: (res) => this.categories.set((res.data ?? []).filter((category) => !category.isDeleted && category.isVisible !== false)),
      error: () => this.categories.set([]),
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.searchText.set(params.get('search') ?? '');
      this.appliedSearch.set(params.get('search') ?? '');
      this.mainCategory.set(params.get('mainCategory') ?? '');
      this.subCategory.set(params.get('subCategory') ?? '');
      this.season.set(params.get('season') ?? '');
      this.isNew.set(params.get('isNew') === 'true');
      this.isBestSeller.set(params.get('isBestSeller') === 'true');
      this.loadSubCategories();
      this.page.set(1);
      this.loadProducts();
    });
  }

  loadProducts(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.productService.getProducts({
      page: this.page(),
      limit: PAGE_SIZE,
      search: this.appliedSearch() || undefined,
      mainCategory: this.mainCategory() || undefined,
      subCategory: this.subCategory() || undefined,
      season: (this.season() as Season) || undefined,
      isNew: this.isNew() || undefined,
      isBestSeller: this.isBestSeller() || undefined,
    }).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        this.products.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? res.data?.length ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        this.products.set([]);
        this.error.set(err.error?.message || 'We could not load products. Please try again.');
        this.loading.set(false);
      },
    });
  }

  applyFilters(): void {
    this.appliedSearch.set(this.searchText().trim());
    this.page.set(1);
    this.loadProducts();
  }

  setCategory(value: string): void { this.mainCategory.set(value); this.subCategory.set(''); this.loadSubCategories(); this.page.set(1); this.loadProducts(); }
  setSubCategory(value: string): void { this.subCategory.set(value); this.page.set(1); this.loadProducts(); }
  setSeason(value: string): void { this.season.set(value); this.page.set(1); this.loadProducts(); }
  loadSubCategories(): void {
    const mainCategory = this.mainCategory();
    if (!mainCategory) { this.subCategories.set([]); return; }
    this.subCategoryService.getAll(mainCategory, 1, 100).subscribe({
      next: (res) => this.subCategories.set((res.data ?? []).filter((category) => !category.isDeleted && category.isVisible !== false)),
      error: () => this.subCategories.set([]),
    });
  }
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  clearFilters(): void {
    this.searchText.set('');
    this.appliedSearch.set('');
    this.mainCategory.set('');
    this.subCategory.set('');
    this.season.set('');
    this.isNew.set(false);
    this.isBestSeller.set(false);
    this.page.set(1);
    this.loadProducts();
  }
}

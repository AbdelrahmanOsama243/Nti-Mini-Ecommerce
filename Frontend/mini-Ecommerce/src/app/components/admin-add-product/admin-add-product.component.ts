import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { CategorySelectorComponent } from '../category-selector/category-selector.component';
import { CreateProduct, ProductCategory, Season } from '../../models/product.model';
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter', 'all_seasons'];

@Component({
  selector: 'app-admin-add-product',
  imports: [ReactiveFormsModule, CategorySelectorComponent],
  templateUrl: './admin-add-product.component.html',
  styleUrl: './admin-add-product.component.css'
})
export class AdminAddProductComponent {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  uploading = signal(false);
  categories = signal<ProductCategory[]>([]);

  readonly seasons = SEASONS;

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(3000)]],
    price: [0, [Validators.required, Validators.min(0)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    isNew: [false],
    isBestSeller: [false],
    isVisible: [true],
    seasons: this.fb.control<string[]>([], [Validators.required, Validators.minLength(1)]),
  });

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }
    if (this.categories().length === 0) {
      this.error.set('Please assign at least one category.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const raw = this.form.getRawValue();
    const selectedSeasons = raw.seasons || [];

    const payload: CreateProduct = {
      name: raw.name!.trim(),
      description: raw.description!.trim(),
      price: Number(raw.price),
      stock: Number(raw.stock),
      categories: this.categories(),
      seasons: selectedSeasons as Season[],
      isNew: raw.isNew === true,
      isBestSeller: raw.isBestSeller === true,
      isVisible: raw.isVisible === true,
    };

    this.productService.createProduct(payload).subscribe({
      next: (res) => {
        const product = res.data;
        if (product) {
          this.router.navigate(['/admin/products', product._id, 'edit']);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to create product. Please try again.');
        this.loading.set(false);
      },
    });
  }

  toggleSeason(season: string): void {
    const current = this.form.get('seasons')?.value as string[] ?? [];
    if (season === 'all_seasons') {
      this.form.get('seasons')?.setValue(current.includes('all_seasons') ? [] : ['all_seasons']);
      this.form.get('seasons')?.markAsTouched();
      return;
    }
    const withoutAll = current.filter((s) => s !== 'all_seasons');
    if (withoutAll.includes(season)) {
      this.form.get('seasons')?.setValue(withoutAll.filter((s) => s !== season));
    } else {
      this.form.get('seasons')?.setValue([...withoutAll, season]);
    }
    this.form.get('seasons')?.markAsTouched();
  }

  isSeasonSelected(season: string): boolean {
    const current = this.form.get('seasons')?.value as string[] ?? [];
    return current.includes(season);
  }

  goBack(): void {
    this.router.navigate(['/admin/products']);
  }

  isSelected(season: string): boolean {
    return this.isSeasonSelected(season);
  }
}

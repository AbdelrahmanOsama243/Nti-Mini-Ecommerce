import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { Product, UpdateProduct, UpdateProductStock, Season, ProductCategory } from '../../models/product.model';
import { CategorySelectorComponent } from '../category-selector/category-selector.component';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter', 'all_seasons'];

@Component({
  selector: 'app-admin-edit-product',
  imports: [ReactiveFormsModule, CategorySelectorComponent, MediaUrlPipe],
  templateUrl: './admin-edit-product.component.html',
  styleUrl: './admin-edit-product.component.css'
})
export class AdminEditProductComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);

  loading = signal(false);
  error = signal<string | null>(null);
  saving = signal(false);
  uploading = signal(false);

  product = signal<Product | null>(null);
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
  });

  stockForm = this.fb.group({
    stock: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
  });

  newImageFiles = signal<File[]>([]);
  newVideoFiles = signal<File[]>([]);
  imagesToDelete = signal<string[]>([]);
  videosToDelete = signal<string[]>([]);
  selectedMediaToReplace = signal<{ path: string; type: 'image' | 'video' } | null>(null);
  replacementFile = signal<File | null>(null);

  ngOnInit(): void {
    const productId = this.route.snapshot.paramMap.get('id');
    if (productId) {
      this.loadProduct(productId);
    }
  }

  loadProduct(productId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.productService.getAdminProductById(productId).subscribe({
      next: (res) => {
        const product = res.data;
        if (product) {
          this.product.set(product);
          this.categories.set(product.categories || []);
          this.form.patchValue({
            name: product.name,
            description: product.description,
            price: product.price,
            stock: product.stock,
            isNew: product.isNew,
            isBestSeller: product.isBestSeller,
            isVisible: product.isVisible,
          });
          this.stockForm.patchValue({ stock: product.stock });
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load product.');
        this.loading.set(false);
      },
    });
  }

  onImageFilesChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.newImageFiles.set([...input.files]);
    }
  }

  onVideoFilesChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.newVideoFiles.set([...input.files]);
    }
  }

  onReplaceTargetChange(event: Event, replacementInput: HTMLInputElement): void {
    const value = (event.target as HTMLSelectElement).value;
    const separatorIndex = value.indexOf(':');
    const type = value.slice(0, separatorIndex);
    const path = value.slice(separatorIndex + 1);
    replacementInput.value = '';
    if ((type !== 'image' && type !== 'video') || !path) {
      this.selectedMediaToReplace.set(null);
      this.replacementFile.set(null);
      return;
    }

    this.selectedMediaToReplace.set({ type, path });
    this.replacementFile.set(null);
  }

  onReplacementFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.replacementFile.set(input.files?.[0] ?? null);
  }

  toggleDeleteImage(path: string): void {
    this.imagesToDelete.update((list) =>
      list.includes(path) ? list.filter((p) => p !== path) : [...list, path],
    );
  }

  toggleDeleteVideo(path: string): void {
    this.videosToDelete.update((list) =>
      list.includes(path) ? list.filter((p) => p !== path) : [...list, path],
    );
  }

  isImageMarkedForDelete(path: string): boolean {
    return this.imagesToDelete().includes(path);
  }

  isVideoMarkedForDelete(path: string): boolean {
    return this.videosToDelete().includes(path);
  }

  updateProduct(): void {
    if (this.form.invalid || this.saving()) {
      return;
    }
    if (this.categories().length === 0) {
      this.error.set('Please assign at least one category.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const raw = this.form.getRawValue();
    const currentProduct = this.product();

    const payload: UpdateProduct = {
      name: raw.name!.trim(),
      description: raw.description!.trim(),
      price: Number(raw.price),
      stock: Number(raw.stock),
      categories: this.categories(),
      seasons: currentProduct?.seasons || [],
      isNew: raw.isNew === true,
      isBestSeller: raw.isBestSeller === true,
      isVisible: raw.isVisible === true,
    };

    this.productService.updateProduct(currentProduct!._id, payload).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.product.set(updated);
          this.form.patchValue({
            name: updated.name,
            description: updated.description,
            price: updated.price,
            stock: updated.stock,
            isNew: updated.isNew,
            isBestSeller: updated.isBestSeller,
            isVisible: updated.isVisible,
          });
          this.stockForm.patchValue({ stock: updated.stock });
        }
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update product.');
        this.saving.set(false);
      },
    });
  }

  updateStock(): void {
    if (this.stockForm.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const raw = this.stockForm.getRawValue();
    const payload: UpdateProductStock = { stock: Number(raw.stock) };
    const currentProduct = this.product();

    this.productService.updateStock(currentProduct!._id, payload).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.product.set(updated);
          this.form.patchValue({ stock: updated.stock });
          this.stockForm.patchValue({ stock: updated.stock });
        }
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update stock.');
        this.saving.set(false);
      },
    });
  }

  toggleVisibility(): void {
    const currentProduct = this.product();
    if (!currentProduct || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    this.productService.toggleVisibility(currentProduct._id).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.product.set(updated);
          this.form.patchValue({ isVisible: updated.isVisible });
        }
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update visibility.');
        this.saving.set(false);
      },
    });
  }

  addMedia(): void {
    const currentProduct = this.product();
    if (!currentProduct || this.uploading()) {
      return;
    }
    if (this.newImageFiles().length === 0 && this.newVideoFiles().length === 0) {
      this.error.set('Please select at least one image or video file.');
      return;
    }

    this.uploading.set(true);
    this.error.set(null);

    const formData = new FormData();
    this.newImageFiles().forEach((file) => formData.append('images', file));
    this.newVideoFiles().forEach((file) => formData.append('videos', file));

    this.productService.addProductMedia(currentProduct._id, formData).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.product.set(updated);
          this.newImageFiles.set([]);
          this.newVideoFiles.set([]);
        }
        this.uploading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to add media.');
        this.uploading.set(false);
      },
    });
  }

  replaceMedia(): void {
    const currentProduct = this.product();
    const target = this.selectedMediaToReplace();
    const file = this.replacementFile();
    if (!currentProduct || !target || !file || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.error.set(null);
    const formData = new FormData();
    formData.append(target.type === 'image' ? 'images' : 'videos', file);

    this.productService.replaceProductMedia(currentProduct._id, formData, target.path).subscribe({
      next: (res) => {
        if (res.data) {
          this.product.set(res.data);
          this.selectedMediaToReplace.set(null);
          this.replacementFile.set(null);
        }
        this.uploading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to replace media.');
        this.uploading.set(false);
      },
    });
  }

  deleteMedia(): void {
    const currentProduct = this.product();
    if (!currentProduct || this.uploading()) {
      return;
    }

    // Process image deletions
    const deleteNext = (): void => {
      const imgPath = this.imagesToDelete()[0];
      const vidPath = this.videosToDelete()[0];

      if (imgPath) {
        this.imagesToDelete.update((list) => list.filter((p) => p !== imgPath));
        this.uploading.set(true);
        this.productService.deleteProductMedia(currentProduct._id, 'image', imgPath).subscribe({
          next: (res) => {
            const updated = res.data;
            if (updated) {
              this.product.set(updated);
            }
            this.uploading.set(false);
            deleteNext();
          },
          error: (err) => {
            this.error.set(err.error?.message || 'Failed to delete media.');
            this.uploading.set(false);
          },
        });
      } else if (vidPath) {
        this.videosToDelete.update((list) => list.filter((p) => p !== vidPath));
        this.uploading.set(true);
        this.productService.deleteProductMedia(currentProduct._id, 'video', vidPath).subscribe({
          next: (res) => {
            const updated = res.data;
            if (updated) {
              this.product.set(updated);
            }
            this.uploading.set(false);
            deleteNext();
          },
          error: (err) => {
            this.error.set(err.error?.message || 'Failed to delete media.');
            this.uploading.set(false);
          },
        });
      }
    };

    deleteNext();
  }

  goBack(): void {
    this.router.navigate(['/admin/products']);
  }

  isSeasonSelected(season: string): boolean {
    const current = this.product()?.seasons ?? [];
    return current.includes(season as Season);
  }

  toggleSeason(season: string): void {
    const currentProduct = this.product();
    if (!currentProduct) {
      return;
    }
    const current = [...currentProduct.seasons];
    if (current.includes(season as Season)) {
      currentProduct.seasons = current.filter((s) => s !== (season as Season));
    } else {
      currentProduct.seasons = [...current, season as Season];
    }
    this.product.set({ ...currentProduct });
  }

  hasChanges(): boolean {
    const p = this.product();
    if (!p) {
      return false;
    }
    const raw = this.form.getRawValue();
    const categoriesChanged =
      this.categories().length !== p.categories.length ||
      this.categories().some(
        (c, i) => c.mainCategory !== p.categories[i]?.mainCategory || c.subCategory !== p.categories[i]?.subCategory,
      );
    return (
      raw.name !== p.name ||
      raw.description !== p.description ||
      Number(raw.price) !== p.price ||
      Number(raw.stock) !== p.stock ||
      raw.isNew !== p.isNew ||
      raw.isBestSeller !== p.isBestSeller ||
      raw.isVisible !== p.isVisible ||
      categoriesChanged
    );
  }

  readonly isStockLow = computed(() => {
    const p = this.product();
    return !!p && p.stock <= 3;
  });
}

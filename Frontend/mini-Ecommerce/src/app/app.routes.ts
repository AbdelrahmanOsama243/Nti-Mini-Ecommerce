import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { HomeComponent } from './pages/home/home.component';
import { AdminLayoutComponent } from './components/admin-layout/admin-layout.component';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard';
import { adminGuard } from './guards/admin.guard';
import { customerGuard } from './guards/customer.guard';

export const routes: Routes = [
  // Public storefront
  { path: '', component: HomeComponent, pathMatch: 'full' },

  // Authentication routes
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },

  // Public testimonials
  {
    path: 'testimonials',
    loadComponent: () => import('./pages/testimonials/testimonials.component').then((m) => m.TestimonialsComponent),
  },
  {
    path: 'products',
    loadComponent: () => import('./pages/products/product-catalog.component').then((m) => m.ProductCatalogComponent),
  },
  {
    path: 'products/:id',
    loadComponent: () => import('./pages/products/product-detail.component').then((m) => m.ProductDetailComponent),
  },

  // Customer cart (public: guests use LocalStorage, authenticated customers use the database cart)
  {
    path: 'cart',
    loadComponent: () => import('./pages/cart/cart.component').then((m) => m.CartComponent),
    canActivate: [customerGuard],
  },

  // Protected customer routes
  {
    path: 'checkout',
    loadComponent: () => import('./pages/checkout/checkout.component').then((m) => m.CheckoutComponent),
    canActivate: [authGuard, customerGuard],
  },
  {
    path: 'my-orders',
    loadComponent: () => import('./pages/my-orders/my-orders.component').then((m) => m.MyOrdersComponent),
    canActivate: [authGuard],
  },
  {
    path: 'account/profile',
    loadComponent: () => import('./pages/account/account.component').then((m) => m.AccountComponent),
    canActivate: [authGuard],
  },
  { path: 'account', redirectTo: '/account/profile', pathMatch: 'full' },
  {
    path: 'orders/:id',
    loadComponent: () => import('./pages/order-details/order-details.component').then((m) => m.OrderDetailsComponent),
    canActivate: [authGuard],
  },
  {
    path: 'reviews/create',
    loadComponent: () => import('./pages/reviews/create-review.component').then((m) => m.CreateReviewComponent),
    canActivate: [authGuard],
  },

  // Admin routes (wrapped in AdminLayout)
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, adminGuard],
    children: [
      { path: 'dashboard', loadComponent: () => import('./components/admin-dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent) },
      { path: 'products', loadComponent: () => import('./components/admin-product-list/admin-product-list.component').then((m) => m.AdminProductListComponent) },
      { path: 'products/add', loadComponent: () => import('./components/admin-add-product/admin-add-product.component').then((m) => m.AdminAddProductComponent) },
      { path: 'products/:id/edit', loadComponent: () => import('./components/admin-edit-product/admin-edit-product.component').then((m) => m.AdminEditProductComponent) },
      { path: 'categories', loadComponent: () => import('./components/admin-main-category-list/admin-main-category-list.component').then((m) => m.AdminMainCategoryListComponent) },
      { path: 'categories/add', loadComponent: () => import('./components/admin-add-main-category/admin-add-main-category.component').then((m) => m.AdminAddMainCategoryComponent) },
      { path: 'categories/:id/edit', loadComponent: () => import('./components/admin-edit-main-category/admin-edit-main-category.component').then((m) => m.AdminEditMainCategoryComponent) },
      { path: 'sub-categories', loadComponent: () => import('./components/admin-sub-category-list/admin-sub-category-list.component').then((m) => m.AdminSubCategoryListComponent) },
      { path: 'sub-categories/add', loadComponent: () => import('./components/admin-add-sub-category/admin-add-sub-category.component').then((m) => m.AdminAddSubCategoryComponent) },
      { path: 'sub-categories/:id/edit', loadComponent: () => import('./components/admin-edit-sub-category/admin-edit-sub-category.component').then((m) => m.AdminEditSubCategoryComponent) },
      { path: 'customers', loadComponent: () => import('./pages/admin-customers/admin-customers.component').then((m) => m.AdminCustomersComponent) },
      { path: 'customers/:userId', loadComponent: () => import('./pages/admin-customers/admin-customer-details.component').then((m) => m.AdminCustomerDetailsComponent) },
      { path: 'orders', loadComponent: () => import('./pages/admin-orders/admin-orders.component').then((m) => m.AdminOrdersComponent) },
      { path: 'orders/:id', loadComponent: () => import('./pages/admin-orders/admin-order-details.component').then((m) => m.AdminOrderDetailsComponent) },
      { path: 'reviews', loadComponent: () => import('./pages/admin-reviews/admin-reviews.component').then((m) => m.AdminReviewsComponent) },
      { path: 'inventory', loadComponent: () => import('./pages/admin-inventory/admin-inventory.component').then((m) => m.AdminInventoryComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/' },
];

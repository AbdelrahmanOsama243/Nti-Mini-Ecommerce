import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { UserService } from '../../services/user.service';
import { UserListItem } from '../../models/user.model';

@Component({
  selector: 'app-admin-customers',
  imports: [DatePipe],
  templateUrl: './admin-customers.component.html',
  styleUrl: './admin-customers.component.css'
})
export class AdminCustomersComponent {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  customers = signal<UserListItem[]>([]);

  constructor() {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService.getAllUsers().subscribe({
      next: (res) => {
        this.customers.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load customers.');
        this.loading.set(false);
      },
    });
  }

  goToCustomerDetails(customerId: string): void {
    this.router.navigate(['/admin/customers', customerId]);
  }

  goBack(): void {
    this.router.navigate(['/admin/dashboard']);
  }
}

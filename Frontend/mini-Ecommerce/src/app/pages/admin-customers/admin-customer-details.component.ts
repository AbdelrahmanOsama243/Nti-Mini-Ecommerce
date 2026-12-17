import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-admin-customer-details',
  imports: [DatePipe],
  templateUrl: './admin-customer-details.component.html',
  styleUrl: './admin-customer-details.component.css'
})
export class AdminCustomerDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);

  loading = signal(false);
  error = signal<string | null>(null);
  notFound = signal(false);

  user = signal<User | null>(null);

  ngOnInit(): void {
    const userId = this.route.snapshot.paramMap.get('userId');
    if (!userId) {
      this.notFound.set(true);
      return;
    }
    this.loadUser(userId);
  }

  loadUser(userId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this.userService.getUserById(userId).subscribe({
      next: (res) => {
        const user = res.data;
        if (user) {
          this.user.set(user);
        } else {
          this.notFound.set(true);
        }
        this.loading.set(false);
      },
      error: (err) => {
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set(err.error?.message || 'Failed to load customer details.');
        }
        this.loading.set(false);
      },
    });
  }

  goToCustomers(): void {
    this.router.navigate(['/admin/customers']);
  }

  goBack(): void {
    this.router.navigate(['/admin/customers']);
  }

  addressLabel(addr: string | { address?: string } | null | undefined): string {
    if (!addr) {
      return '';
    }
    if (typeof addr === 'object') {
      return addr.address ?? String(addr);
    }
    return addr;
  }

  phoneLabel(phone: string | { number?: string } | null | undefined): string {
    if (!phone) {
      return '';
    }
    if (typeof phone === 'object') {
      return phone.number ?? String(phone);
    }
    return phone;
  }
}

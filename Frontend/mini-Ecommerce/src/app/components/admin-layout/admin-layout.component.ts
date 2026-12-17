import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { filter } from 'rxjs';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  collapsed = signal(false);
  sidebarOpen = signal(false);
  pageTitle = signal('Overview');
  currentUser = this.auth.currentUser;

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      const path = this.router.url.split('?')[0];
      const last = path.split('/').filter(Boolean).pop() ?? 'dashboard';
      this.pageTitle.set(last === 'dashboard' ? 'Overview' : last.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()));
      this.sidebarOpen.set(false);
    });
  }

  logout(): void {
    this.auth.logout();
  }

  toggleSidebar(): void {
    if (window.matchMedia('(max-width: 1024px)').matches) {
      this.sidebarOpen.update((open) => !open);
    } else {
      this.collapsed.update((value) => !value);
    }
  }

  goToStorefront(): void {
    this.router.navigate(['/']);
  }
}

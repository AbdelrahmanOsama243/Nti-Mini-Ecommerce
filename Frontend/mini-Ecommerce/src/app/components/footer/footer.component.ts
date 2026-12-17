import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css',
})
export class FooterComponent {
  private readonly router = inject(Router);
  readonly year = new Date().getFullYear();
  readonly isAdminArea = signal(this.router.url.startsWith('/admin'));

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.isAdminArea.set(this.router.url.startsWith('/admin'));
    });
  }
}

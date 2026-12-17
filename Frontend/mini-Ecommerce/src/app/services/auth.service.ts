import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { User, UserRole } from '../models/user.model';
import { CartService } from './cart.service';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../storage/guest-cart.storage';

interface AuthUserDto {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  addresses?: string[];
  phoneNumbers?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface AuthResponse {
  success: boolean;
  message?: string;
  token: string;
  user: AuthUserDto;
}

interface MeResponse {
  success: boolean;
  message?: string;
  user: AuthUserDto;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

type StoredUser = Pick<User, '_id' | 'name' | 'email' | 'role'>;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);

  private _currentUser = signal<User | null>(null);
  private _isAuthenticated = signal(false);
  private _restoreComplete = signal(false);

  currentUser = this._currentUser.asReadonly();
  isAuthenticated = this._isAuthenticated.asReadonly();
  restoreComplete = this._restoreComplete.asReadonly();
  role = computed<UserRole | null>(() => this._currentUser()?.role ?? null);

  constructor() {
    this.restoreSession();
  }

  login(payload: LoginPayload) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, payload).pipe(
      tap((res) => this.applyAuthResponse(res)),
    );
  }

  register(payload: RegisterPayload) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, payload).pipe(
      tap((res) => this.applyAuthResponse(res)),
    );
  }

  logout(): void {
    // The backend logout endpoint is stateless; call it but never leave the
    // user half-logged-in if it fails (e.g. offline / token already expired).
    this.http.post(`${this.apiUrl}/logout`, {}).subscribe({
      next: () => {},
      error: () => {},
    });
    this.clearAuthState();
    this.router.navigate(['/']);
  }

  /**
   * Restores the session on application startup.
   * Reads the persisted token, rejects locally-expired tokens, then verifies
   * the session with GET /api/auth/me and refreshes the user from the backend.
   */
  restoreSession(): void {
    const token = this.readToken();
    if (!token) {
      this.clearAuthStorage();
      this._restoreComplete.set(true);
      return;
    }

    if (this.isTokenExpired(token)) {
      this.clearAuthState();
      this._restoreComplete.set(true);
      return;
    }

    const cachedUser = this.readStoredUser();
    if (cachedUser) {
      this._currentUser.set(cachedUser);
    }

    this.http.get<MeResponse>(`${this.apiUrl}/me`).subscribe({
      next: (res) => {
        if (res.user) {
          const user = this.mapUser(res.user);
          this._currentUser.set(user);
          this._isAuthenticated.set(true);
          this.persistUser(user);
        } else {
          this.clearAuthState();
        }
        this._restoreComplete.set(true);
      },
      error: (err) => {
        const status = err?.status;
        if (status === 401 || status === 403) {
          // Invalid, expired, or revoked session.
          this.clearAuthState();
        } else {
          // Temporary network/server failure: keep the persisted token so the
          // session can be recovered, but do not claim to be authenticated.
          this._isAuthenticated.set(false);
          this._currentUser.set(cachedUser);
        }
        this._restoreComplete.set(true);
      },
    });
  }

  setSession(token: string, user: User): void {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    this.persistUser(user);
    this._currentUser.set(user);
    this._isAuthenticated.set(true);
    this._restoreComplete.set(true);
  }

  updateCurrentUser(user: User): void {
    this.persistUser(user);
    this._currentUser.set(user);
  }

  clearAuthState(): void {
    this.clearAuthStorage();
    this._currentUser.set(null);
    this._isAuthenticated.set(false);
    this.cartService.resetCart();
  }

  private applyAuthResponse(res: AuthResponse): void {
    if (res?.token && res?.user) {
      this.setSession(res.token, this.mapUser(res.user));
    }
  }

  private mapUser(dto: AuthUserDto): User {
    const now = dto.createdAt ?? new Date().toISOString();
    return {
      _id: dto._id,
      name: dto.name,
      email: dto.email,
      role: dto.role,
      addresses: dto.addresses ?? [],
      phoneNumbers: dto.phoneNumbers ?? [],
      isDeleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: dto.updatedAt ?? now,
    };
  }

  private readToken(): string | null {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const decoded = jwtDecode<{ exp?: number }>(token);
      if (typeof decoded.exp !== 'number') {
        return false;
      }
      return decoded.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  private readStoredUser(): User | null {
    try {
      const raw = localStorage.getItem(AUTH_USER_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<StoredUser>;
      if (!parsed || typeof parsed._id !== 'string' || typeof parsed.role !== 'string') {
        return null;
      }
      if (parsed.role !== 'customer' && parsed.role !== 'admin') {
        return null;
      }
      const now = new Date().toISOString();
      return {
        _id: parsed._id,
        name: typeof parsed.name === 'string' ? parsed.name : '',
        email: typeof parsed.email === 'string' ? parsed.email : '',
        role: parsed.role,
        addresses: [],
        phoneNumbers: [],
        isDeleted: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      };
    } catch {
      return null;
    }
  }

  private persistUser(user: User): void {
    const minimal: StoredUser = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    try {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(minimal));
    } catch {
      // LocalStorage may be unavailable; in-memory state still works.
    }
  }

  /** Removes only application authentication entries, never the guest cart. */
  private clearAuthStorage(): void {
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}

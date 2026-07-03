import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthResponse, User } from './models';

const TOKEN_KEY = 'linkup_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly currentUser = signal<User | null>(null);

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get isLoggedIn(): boolean {
    return this.token !== null;
  }

  login(username: string, password: string) {
    return this.http.post<AuthResponse>('/api/auth/login', { username, password })
      .pipe(tap(res => this.storeSession(res)));
  }

  register(data: { username: string; email: string; password: string; fullName: string }) {
    return this.http.post<AuthResponse>('/api/auth/register', data)
      .pipe(tap(res => this.storeSession(res)));
  }

  /** Restore the session on app start; logs out if the token is stale. */
  loadCurrentUser(): void {
    if (!this.isLoggedIn) return;
    this.http.get<User>('/api/users/me').subscribe({
      next: user => this.currentUser.set(user),
      error: () => this.logout(),
    });
  }

  updateCurrentUser(user: User): void {
    this.currentUser.set(user);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  private storeSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    this.currentUser.set(res.user);
  }
}

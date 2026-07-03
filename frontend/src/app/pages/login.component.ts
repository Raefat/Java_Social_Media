import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ChatService } from '../core/chat.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-brand">
        <h1>LinkUp</h1>
        <p>Connect with friends and the world around you on LinkUp.</p>
      </div>
      <div class="card auth-card">
        <form (ngSubmit)="submit()">
          <input name="username" placeholder="Username" [(ngModel)]="username" required autofocus />
          <input name="password" type="password" placeholder="Password" [(ngModel)]="password" required />
          @if (error()) { <div class="error-text">{{ error() }}</div> }
          <button class="btn btn-primary btn-big" type="submit" [disabled]="loading()">
            {{ loading() ? 'Logging in…' : 'Log in' }}
          </button>
        </form>
        <div class="divider"></div>
        <a routerLink="/register" class="btn btn-success btn-big">Create new account</a>
        <p class="muted hint">Demo accounts: alice / bob / carol — password <b>password123</b></p>
      </div>
    </div>
  `,
  styles: `
    .auth-page {
      min-height: 100vh;
      display: flex; align-items: center; justify-content: center;
      gap: 60px; padding: 24px; flex-wrap: wrap;
    }
    .auth-brand { max-width: 460px; }
    .auth-brand h1 { color: var(--primary); font-size: 56px; letter-spacing: -2px; margin-bottom: 8px; }
    .auth-brand p { font-size: 24px; line-height: 1.3; }
    .auth-card { width: 100%; max-width: 400px; padding: 20px; margin: 0; }
    form { display: flex; flex-direction: column; gap: 12px; }
    input { font-size: 17px; padding: 13px 16px; }
    .btn-big { padding: 12px; font-size: 17px; width: 100%; }
    .divider { border-top: 1px solid var(--divider); margin: 18px 0; }
    .hint { text-align: center; margin-top: 14px; font-size: 13px; }
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private chat = inject(ChatService);
  private router = inject(Router);

  username = '';
  password = '';
  loading = signal(false);
  error = signal('');

  submit(): void {
    if (!this.username || !this.password) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: () => {
        this.chat.connect();
        this.router.navigate(['/']);
      },
      error: err => {
        this.error.set(err.error?.message ?? 'Login failed');
        this.loading.set(false);
      },
    });
  }
}

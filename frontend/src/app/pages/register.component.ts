import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ChatService } from '../core/chat.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="card auth-card">
        <h2>Create a new account</h2>
        <p class="muted">It's quick and easy.</p>
        <div class="divider"></div>
        <form (ngSubmit)="submit()">
          <input name="fullName" placeholder="Full name" [(ngModel)]="fullName" required />
          <input name="username" placeholder="Username" [(ngModel)]="username" required />
          <input name="email" type="email" placeholder="Email" [(ngModel)]="email" required />
          <input name="password" type="password" placeholder="New password (min 6 characters)"
                 [(ngModel)]="password" required />
          @if (error()) { <div class="error-text">{{ error() }}</div> }
          <button class="btn btn-success btn-big" type="submit" [disabled]="loading()">
            {{ loading() ? 'Creating account…' : 'Sign Up' }}
          </button>
        </form>
        <p class="hint"><a routerLink="/login" class="link">Already have an account?</a></p>
      </div>
    </div>
  `,
  styles: `
    .auth-page {
      min-height: 100vh;
      display: flex; align-items: center; justify-content: center; padding: 24px;
    }
    .auth-card { width: 100%; max-width: 440px; padding: 20px; margin: 0; }
    h2 { font-size: 28px; }
    .divider { border-top: 1px solid var(--divider); margin: 14px -20px; }
    form { display: flex; flex-direction: column; gap: 12px; }
    .btn-big { padding: 12px; font-size: 17px; width: 60%; margin: 6px auto 0; }
    .hint { text-align: center; margin-top: 16px; }
    .link { color: var(--primary); font-weight: 600; }
  `,
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private chat = inject(ChatService);
  private router = inject(Router);

  fullName = '';
  username = '';
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  submit(): void {
    this.loading.set(true);
    this.error.set('');
    this.auth.register({
      fullName: this.fullName.trim(),
      username: this.username.trim(),
      email: this.email.trim(),
      password: this.password,
    }).subscribe({
      next: () => {
        this.chat.connect();
        this.router.navigate(['/']);
      },
      error: err => {
        this.error.set(err.error?.message ?? 'Registration failed');
        this.loading.set(false);
      },
    });
  }
}

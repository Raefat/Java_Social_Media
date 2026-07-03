import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../core/auth.service';
import { ChatService } from '../core/chat.service';
import { UserService } from '../core/user.service';
import { User } from '../core/models';
import { AvatarComponent } from './avatar.component';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, AvatarComponent],
  template: `
    <nav>
      <div class="nav-inner">
        <div class="nav-left">
          <a routerLink="/" class="logo">LinkUp</a>
          <div class="search-wrap">
            <input type="search" placeholder="Search LinkUp"
                   [value]="query()" (input)="onSearch($event)" (focus)="showResults.set(true)" />
            @if (showResults() && results().length > 0) {
              <div class="search-results card">
                @for (user of results(); track user.id) {
                  <a class="result" [routerLink]="['/profile', user.id]" (click)="clearSearch()">
                    <app-avatar [user]="user" [size]="32" />
                    <div>
                      <div class="result-name">{{ user.fullName }}</div>
                      <div class="muted result-username">&#64;{{ user.username }}</div>
                    </div>
                  </a>
                }
              </div>
            }
          </div>
        </div>

        <div class="nav-center">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" title="Home">
            <svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3z"/></svg>
          </a>
          <a routerLink="/friends" routerLinkActive="active" title="Friends">
            <svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
          </a>
          <a routerLink="/chat" routerLinkActive="active" title="Chat" class="chat-link">
            <svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
            @if (chat.unreadCount() > 0) {
              <span class="badge">{{ chat.unreadCount() }}</span>
            }
          </a>
        </div>

        <div class="nav-right">
          @if (auth.currentUser(); as me) {
            <a class="me-link" [routerLink]="['/profile', me.id]">
              <app-avatar [user]="me" [size]="32" />
              <span class="me-name">{{ me.fullName.split(' ')[0] }}</span>
            </a>
          }
          <button class="btn btn-light" (click)="auth.logout()">Log out</button>
        </div>
      </div>
    </nav>
  `,
  styles: `
    nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 100;
      background: var(--surface);
      box-shadow: var(--shadow);
      height: var(--navbar-h);
    }
    .nav-inner {
      max-width: 1200px; margin: 0 auto; height: 100%;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 16px; gap: 12px;
    }
    .nav-left { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
    .logo { color: var(--primary); font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .search-wrap { position: relative; max-width: 240px; width: 100%; }
    .search-wrap input { border-radius: 999px; background: var(--bg); border: none; padding: 9px 16px; }
    .search-results {
      position: absolute; top: 44px; left: 0; width: 300px;
      padding: 8px; margin: 0; max-height: 400px; overflow-y: auto;
    }
    .result { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 6px; }
    .result:hover { background: var(--hover); }
    .result-name { font-weight: 600; }
    .result-username { font-size: 13px; }
    .nav-center { display: flex; gap: 8px; }
    .nav-center a {
      position: relative;
      display: flex; align-items: center; justify-content: center;
      width: 56px; height: 44px; border-radius: 8px;
      color: var(--text-secondary);
    }
    .nav-center a:hover { background: var(--hover); }
    .nav-center a.active { color: var(--primary); box-shadow: inset 0 -3px 0 var(--primary); border-radius: 8px 8px 0 0; }
    .badge {
      position: absolute; top: 2px; right: 8px;
      background: var(--danger); color: #fff;
      font-size: 11px; font-weight: 700;
      min-width: 18px; height: 18px; border-radius: 9px;
      display: flex; align-items: center; justify-content: center; padding: 0 4px;
    }
    .nav-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .me-link { display: flex; align-items: center; gap: 8px; padding: 4px 8px 4px 4px; border-radius: 999px; }
    .me-link:hover { background: var(--hover); }
    .me-name { font-weight: 600; }
    @media (max-width: 700px) {
      .me-name, .search-wrap { display: none; }
    }
  `,
})
export class NavbarComponent {
  auth = inject(AuthService);
  chat = inject(ChatService);
  private userService = inject(UserService);
  private host = inject(ElementRef);

  query = signal('');
  results = signal<User[]>([]);
  showResults = signal(false);

  private search$ = new Subject<string>();

  constructor() {
    this.search$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap(q => this.userService.search(q)),
      takeUntilDestroyed(),
    ).subscribe(users => this.results.set(users));
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    if (value.trim()) {
      this.search$.next(value.trim());
      this.showResults.set(true);
    } else {
      this.results.set([]);
    }
  }

  clearSearch(): void {
    this.query.set('');
    this.results.set([]);
    this.showResults.set(false);
  }

  @HostListener('document:click', ['$event'])
  onOutsideClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target)) {
      this.showResults.set(false);
    }
  }
}

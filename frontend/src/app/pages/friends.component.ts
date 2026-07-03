import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FriendService } from '../core/friend.service';
import { UserService } from '../core/user.service';
import { FriendRequest, User } from '../core/models';
import { AvatarComponent } from '../shared/avatar.component';
import { TimeAgoPipe } from '../shared/time-ago.pipe';

@Component({
  selector: 'app-friends',
  imports: [FormsModule, RouterLink, AvatarComponent, TimeAgoPipe],
  template: `
    <div class="page">
      @if (requests().length > 0) {
        <div class="card section">
          <h2>Friend requests</h2>
          @for (r of requests(); track r.friendshipId) {
            <div class="row">
              <a [routerLink]="['/profile', r.requester.id]"><app-avatar [user]="r.requester" [size]="48" /></a>
              <div class="row-info">
                <a class="name" [routerLink]="['/profile', r.requester.id]">{{ r.requester.fullName }}</a>
                <span class="muted">{{ r.createdAt | timeAgo }}</span>
              </div>
              <button class="btn btn-primary" (click)="accept(r)">Confirm</button>
              <button class="btn btn-light" (click)="decline(r)">Delete</button>
            </div>
          }
        </div>
      }

      <div class="card section">
        <h2>Find people</h2>
        <input type="search" placeholder="Search by name or username…"
               [ngModel]="searchQuery()" (ngModelChange)="onSearch($event)" />
        @for (user of searchResults(); track user.id) {
          <div class="row">
            <a [routerLink]="['/profile', user.id]"><app-avatar [user]="user" [size]="48" /></a>
            <div class="row-info">
              <a class="name" [routerLink]="['/profile', user.id]">{{ user.fullName }}</a>
              <span class="muted">&#64;{{ user.username }}</span>
            </div>
            @if (!isFriend(user.id) && !sentTo().has(user.id)) {
              <button class="btn btn-primary" (click)="addFriend(user.id)">➕ Add friend</button>
            } @else if (sentTo().has(user.id)) {
              <button class="btn btn-light" disabled>Request sent</button>
            } @else {
              <span class="chip">Friends</span>
            }
          </div>
        }
      </div>

      <div class="card section">
        <h2>My friends <span class="muted">({{ friends().length }})</span></h2>
        @for (f of friends(); track f.id) {
          <div class="row">
            <a [routerLink]="['/profile', f.id]"><app-avatar [user]="f" [size]="48" /></a>
            <div class="row-info">
              <a class="name" [routerLink]="['/profile', f.id]">{{ f.fullName }}</a>
              <span class="muted">&#64;{{ f.username }}</span>
            </div>
            <a class="btn btn-light" [routerLink]="['/chat']" [queryParams]="{ user: f.id }">💬 Message</a>
            <button class="btn btn-danger" (click)="unfriend(f)">Remove</button>
          </div>
        } @empty {
          <p class="muted empty-state">No friends yet — search above to find people you know.</p>
        }
      </div>
    </div>
  `,
  styles: `
    .section { padding: 16px 20px; h2 { margin-bottom: 12px; font-size: 20px; } }
    .row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--divider); }
    .row-info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .name { font-weight: 600; &:hover { text-decoration: underline; } }
    input { margin-bottom: 8px; }
  `,
})
export class FriendsComponent implements OnInit {
  private friendService = inject(FriendService);
  private userService = inject(UserService);

  requests = signal<FriendRequest[]>([]);
  friends = signal<User[]>([]);
  searchResults = signal<User[]>([]);
  searchQuery = signal('');
  sentTo = signal(new Set<number>());

  private search$ = new Subject<string>();

  constructor() {
    this.search$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap(q => this.userService.search(q)),
      takeUntilDestroyed(),
    ).subscribe(users => this.searchResults.set(users));
  }

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.friendService.pendingRequests().subscribe(list => this.requests.set(list));
    this.friendService.myFriends().subscribe(list => this.friends.set(list));
  }

  onSearch(value: string): void {
    this.searchQuery.set(value);
    if (value.trim()) this.search$.next(value.trim());
    else this.searchResults.set([]);
  }

  isFriend(userId: number): boolean {
    return this.friends().some(f => f.id === userId);
  }

  addFriend(userId: number): void {
    this.friendService.sendRequest(userId).subscribe(() => {
      this.sentTo.update(s => new Set(s).add(userId));
    });
  }

  accept(request: FriendRequest): void {
    this.friendService.accept(request.friendshipId).subscribe(() => this.refresh());
  }

  decline(request: FriendRequest): void {
    this.friendService.decline(request.friendshipId).subscribe(() => this.refresh());
  }

  unfriend(user: User): void {
    if (!confirm(`Remove ${user.fullName} from your friends?`)) return;
    this.friendService.unfriend(user.id).subscribe(() => this.refresh());
  }
}

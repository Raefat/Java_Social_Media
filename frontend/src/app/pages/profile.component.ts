import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { FriendService } from '../core/friend.service';
import { PostService } from '../core/post.service';
import { UserService } from '../core/user.service';
import { Post, Profile, User } from '../core/models';
import { AvatarComponent } from '../shared/avatar.component';
import { PostCardComponent } from '../shared/post-card.component';
import { PostComposerComponent } from '../shared/post-composer.component';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, RouterLink, AvatarComponent, PostCardComponent, PostComposerComponent],
  template: `
    @if (profile(); as p) {
      <div class="cover"></div>
      <div class="page page-wide profile-page">
        <div class="card profile-head">
          <div class="head-row">
            <app-avatar [user]="p.user" [size]="120" />
            <div class="head-info">
              <h1>{{ p.user.fullName }}</h1>
              <div class="muted">&#64;{{ p.user.username }} · {{ p.friendCount }} friends · {{ p.postCount }} posts</div>
              @if (p.user.bio) { <p class="bio">{{ p.user.bio }}</p> }
            </div>
            <div class="head-actions">
              @switch (p.friendshipStatus) {
                @case ('SELF') {
                  <button class="btn btn-light" (click)="editing.set(!editing())">✏️ Edit profile</button>
                }
                @case ('NONE') {
                  <button class="btn btn-primary" (click)="addFriend()">➕ Add friend</button>
                }
                @case ('PENDING_SENT') {
                  <button class="btn btn-light" disabled>Request sent</button>
                }
                @case ('PENDING_RECEIVED') {
                  <a class="btn btn-primary" routerLink="/friends">Respond to request</a>
                }
                @case ('FRIENDS') {
                  <button class="btn btn-light" (click)="unfriend()">✓ Friends</button>
                }
              }
              @if (p.friendshipStatus !== 'SELF') {
                <a class="btn btn-primary" [routerLink]="['/chat']" [queryParams]="{ user: p.user.id }">💬 Message</a>
              }
            </div>
          </div>

          @if (editing()) {
            <form class="edit-form" (ngSubmit)="saveProfile()">
              <label>Full name <input [(ngModel)]="editFullName" name="fullName" required /></label>
              <label>Bio <textarea [(ngModel)]="editBio" name="bio" rows="2"></textarea></label>
              <label class="btn btn-light avatar-btn">
                🖼️ Change photo
                <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden
                       (change)="onAvatarSelected($event)" />
              </label>
              @if (editAvatarUrl) { <span class="chip">New photo selected</span> }
              <div class="edit-actions">
                <button type="button" class="btn btn-light" (click)="editing.set(false)">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">Save</button>
              </div>
            </form>
          }
        </div>

        <div class="columns">
          <aside>
            <div class="card friends-card">
              <h3>Friends</h3>
              @for (f of friends(); track f.id) {
                <a class="friend-row" [routerLink]="['/profile', f.id]">
                  <app-avatar [user]="f" [size]="36" />
                  <span>{{ f.fullName }}</span>
                </a>
              } @empty {
                <p class="muted">No friends yet.</p>
              }
            </div>
          </aside>

          <main>
            @if (p.friendshipStatus === 'SELF') {
              <app-post-composer (created)="onCreated($event)" />
            }
            @for (post of posts(); track post.id) {
              <app-post-card [post]="post" (deleted)="onDeleted($event)" (shared)="onCreated($event)" />
            } @empty {
              <div class="empty-state card" style="padding: 32px">No posts yet.</div>
            }
            @if (hasMore()) {
              <button class="btn btn-light load-more" (click)="loadPosts()">Load more</button>
            }
          </main>
        </div>
      </div>
    } @else {
      <div class="page"><div class="spinner"></div></div>
    }
  `,
  styles: `
    .cover {
      height: 220px;
      margin-top: var(--navbar-h);
      background: linear-gradient(120deg, #1877f2 0%, #7bb6ff 60%, #e7f3ff 100%);
    }
    .profile-page { padding-top: 0; }
    .profile-head { margin-top: -48px; padding: 16px 24px; position: relative; }
    .head-row { display: flex; gap: 20px; align-items: flex-end; flex-wrap: wrap; }
    .head-info { flex: 1; min-width: 200px; }
    h1 { font-size: 28px; }
    .bio { margin-top: 6px; }
    .head-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .edit-form {
      margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--divider);
      display: flex; flex-direction: column; gap: 10px;
      label { font-weight: 600; font-size: 14px; display: flex; flex-direction: column; gap: 4px; }
    }
    .avatar-btn { align-self: flex-start; }
    .edit-actions { display: flex; gap: 8px; justify-content: flex-end; }
    .columns { display: grid; grid-template-columns: 300px 1fr; gap: 16px; margin-top: 16px; }
    @media (max-width: 800px) { .columns { grid-template-columns: 1fr; } }
    .friends-card { padding: 16px; h3 { margin-bottom: 10px; } }
    .friend-row {
      display: flex; align-items: center; gap: 10px;
      padding: 8px; border-radius: 6px; font-weight: 600;
      &:hover { background: var(--hover); }
    }
    .load-more { width: 100%; padding: 12px; }
  `,
})
export class ProfileComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private userService = inject(UserService);
  private postService = inject(PostService);
  private friendService = inject(FriendService);

  profile = signal<Profile | null>(null);
  friends = signal<User[]>([]);
  posts = signal<Post[]>([]);
  hasMore = signal(false);
  page = 0;

  editing = signal(false);
  saving = signal(false);
  editFullName = '';
  editBio = '';
  editAvatarUrl: string | null = null;

  private userId = 0;

  constructor() {
    this.route.paramMap.subscribe(params => {
      this.userId = Number(params.get('id'));
      this.reload();
    });
  }

  reload(): void {
    this.profile.set(null);
    this.posts.set([]);
    this.page = 0;
    this.editing.set(false);
    this.userService.getProfile(this.userId).subscribe(p => {
      this.profile.set(p);
      this.editFullName = p.user.fullName;
      this.editBio = p.user.bio ?? '';
      this.editAvatarUrl = null;
    });
    this.friendService.friendsOf(this.userId).subscribe(list => this.friends.set(list));
    this.loadPosts();
  }

  loadPosts(): void {
    this.postService.getUserPosts(this.userId, this.page).subscribe(res => {
      this.posts.update(list => [...list, ...res.items]);
      this.hasMore.set(res.hasMore);
      this.page++;
    });
  }

  addFriend(): void {
    this.friendService.sendRequest(this.userId).subscribe(() => this.reload());
  }

  unfriend(): void {
    if (!confirm('Remove this friend?')) return;
    this.friendService.unfriend(this.userId).subscribe(() => this.reload());
  }

  onAvatarSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.postService.uploadImage(file).subscribe(res => (this.editAvatarUrl = res.url));
  }

  saveProfile(): void {
    this.saving.set(true);
    this.userService.updateProfile({
      fullName: this.editFullName.trim(),
      bio: this.editBio.trim() || null,
      avatarUrl: this.editAvatarUrl ?? this.profile()?.user.avatarUrl ?? null,
    }).subscribe({
      next: user => {
        this.auth.updateCurrentUser(user);
        this.saving.set(false);
        this.reload();
      },
      error: () => this.saving.set(false),
    });
  }

  onCreated(post: Post): void {
    this.posts.update(list => [post, ...list]);
  }

  onDeleted(postId: number): void {
    this.posts.update(list => list.filter(p => p.id !== postId));
  }
}

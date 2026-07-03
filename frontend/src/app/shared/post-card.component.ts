import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { PostService } from '../core/post.service';
import { Comment, Post } from '../core/models';
import { AvatarComponent } from './avatar.component';
import { TimeAgoPipe } from './time-ago.pipe';

@Component({
  selector: 'app-post-card',
  imports: [FormsModule, RouterLink, AvatarComponent, TimeAgoPipe],
  template: `
    <article class="card post">
      <header>
        <a [routerLink]="['/profile', post().author.id]">
          <app-avatar [user]="post().author" [size]="40" />
        </a>
        <div class="head-text">
          <a class="author" [routerLink]="['/profile', post().author.id]">{{ post().author.fullName }}</a>
          <span class="muted time">{{ post().createdAt | timeAgo }}
            @if (post().sharedPost) { · shared a post }
          </span>
        </div>
        @if (isMine()) {
          <button class="delete-btn" title="Delete post" (click)="remove()">🗑️</button>
        }
      </header>

      @if (post().content) { <p class="content">{{ post().content }}</p> }
      @if (post().imageUrl) { <img class="post-img" [src]="post().imageUrl" alt="post image" /> }

      @if (post().sharedPost; as shared) {
        <div class="shared-box">
          <header>
            <a [routerLink]="['/profile', shared.author.id]">
              <app-avatar [user]="shared.author" [size]="32" />
            </a>
            <div class="head-text">
              <a class="author" [routerLink]="['/profile', shared.author.id]">{{ shared.author.fullName }}</a>
              <span class="muted time">{{ shared.createdAt | timeAgo }}</span>
            </div>
          </header>
          @if (shared.content) { <p class="content">{{ shared.content }}</p> }
          @if (shared.imageUrl) { <img class="post-img" [src]="shared.imageUrl" alt="shared post image" /> }
        </div>
      }

      <div class="stats muted">
        <span>@if (likeCount() > 0) { 👍 {{ likeCount() }} }</span>
        <span>
          @if (post().commentCount + newComments() > 0) { {{ post().commentCount + newComments() }} comments · }
          @if (post().shareCount > 0) { {{ post().shareCount }} shares }
        </span>
      </div>

      <div class="actions">
        <button [class.liked]="liked()" (click)="toggleLike()">👍 Like</button>
        <button (click)="toggleComments()">💬 Comment</button>
        <button (click)="shareOpen.set(!shareOpen())">↪️ Share</button>
      </div>

      @if (shareOpen()) {
        <div class="share-box">
          <input placeholder="Say something about this… (optional)" [(ngModel)]="shareText" />
          <button class="btn btn-primary" (click)="share()" [disabled]="sharing()">Share now</button>
        </div>
      }

      @if (commentsOpen()) {
        <div class="comments">
          @if (loadingComments()) { <div class="spinner"></div> }
          @for (c of comments(); track c.id) {
            <div class="comment">
              <a [routerLink]="['/profile', c.author.id]">
                <app-avatar [user]="c.author" [size]="32" />
              </a>
              <div class="bubble">
                <a class="author" [routerLink]="['/profile', c.author.id]">{{ c.author.fullName }}</a>
                <div>{{ c.content }}</div>
              </div>
              <span class="muted time">{{ c.createdAt | timeAgo }}</span>
            </div>
          }
          <div class="comment-input">
            @if (auth.currentUser(); as me) { <app-avatar [user]="me" [size]="32" /> }
            <input placeholder="Write a comment…" [(ngModel)]="commentText"
                   (keyup.enter)="addComment()" />
          </div>
        </div>
      }
    </article>
  `,
  styles: `
    .post { padding: 14px 16px 6px; }
    header { display: flex; align-items: center; gap: 10px; }
    .head-text { display: flex; flex-direction: column; flex: 1; min-width: 0; }
    .author { font-weight: 600; }
    .author:hover { text-decoration: underline; }
    .time { font-size: 13px; }
    .delete-btn { opacity: 0.6; padding: 6px; border-radius: 50%; }
    .delete-btn:hover { opacity: 1; background: var(--hover); }
    .content { margin: 10px 0; white-space: pre-wrap; word-wrap: break-word; }
    .post-img { width: 100%; border-radius: 8px; margin-bottom: 8px; max-height: 500px; object-fit: cover; }
    .shared-box {
      border: 1px solid var(--divider); border-radius: 8px;
      padding: 12px; margin: 10px 0;
    }
    .stats { display: flex; justify-content: space-between; font-size: 14px; padding: 8px 2px; }
    .actions {
      display: flex; border-top: 1px solid var(--divider);
      button {
        flex: 1; padding: 8px; border-radius: 6px; margin: 4px 2px;
        color: var(--text-secondary); font-weight: 600;
        &:hover { background: var(--hover); }
        &.liked { color: var(--primary); }
      }
    }
    .share-box { display: flex; gap: 8px; padding: 8px 0 12px; }
    .comments { border-top: 1px solid var(--divider); padding: 10px 0; }
    .comment { display: flex; gap: 8px; margin-bottom: 8px; align-items: flex-start; }
    .bubble {
      background: var(--bg); border-radius: 14px; padding: 8px 12px;
      max-width: 80%;
    }
    .comment .time { font-size: 12px; align-self: center; }
    .comment-input { display: flex; gap: 8px; align-items: center; margin-top: 6px; }
    .comment-input input { border-radius: 999px; background: var(--bg); border: none; }
  `,
})
export class PostCardComponent {
  auth = inject(AuthService);
  private postService = inject(PostService);

  post = input.required<Post>();
  deleted = output<number>();
  shared = output<Post>();

  liked = signal(false);
  likeCount = signal(0);
  private initialized = false;

  commentsOpen = signal(false);
  loadingComments = signal(false);
  comments = signal<Comment[]>([]);
  newComments = signal(0);
  commentText = '';

  shareOpen = signal(false);
  shareText = '';
  sharing = signal(false);

  ngOnInit(): void {
    if (!this.initialized) {
      this.liked.set(this.post().likedByMe);
      this.likeCount.set(this.post().likeCount);
      this.initialized = true;
    }
  }

  isMine(): boolean {
    return this.auth.currentUser()?.id === this.post().author.id;
  }

  toggleLike(): void {
    // optimistic update, corrected by the server response
    this.liked.update(v => !v);
    this.likeCount.update(n => n + (this.liked() ? 1 : -1));
    this.postService.toggleLike(this.post().id).subscribe({
      next: res => { this.liked.set(res.liked); this.likeCount.set(res.likeCount); },
      error: () => {
        this.liked.update(v => !v);
        this.likeCount.update(n => n + (this.liked() ? 1 : -1));
      },
    });
  }

  toggleComments(): void {
    this.commentsOpen.update(v => !v);
    if (this.commentsOpen() && this.comments().length === 0) {
      this.loadingComments.set(true);
      this.postService.getComments(this.post().id).subscribe(list => {
        this.comments.set(list);
        this.loadingComments.set(false);
      });
    }
  }

  addComment(): void {
    const text = this.commentText.trim();
    if (!text) return;
    this.commentText = '';
    this.postService.addComment(this.post().id, text).subscribe(c => {
      this.comments.update(list => [...list, c]);
      this.newComments.update(n => n + 1);
    });
  }

  share(): void {
    if (this.sharing()) return;
    this.sharing.set(true);
    this.postService.create({ content: this.shareText.trim(), sharedPostId: this.post().id })
      .subscribe({
        next: post => {
          this.shareOpen.set(false);
          this.shareText = '';
          this.sharing.set(false);
          this.shared.emit(post);
        },
        error: () => this.sharing.set(false),
      });
  }

  remove(): void {
    if (!confirm('Delete this post?')) return;
    this.postService.delete(this.post().id).subscribe(() => this.deleted.emit(this.post().id));
  }
}

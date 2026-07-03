import { Component, OnInit, inject, signal } from '@angular/core';
import { PostService } from '../core/post.service';
import { Post } from '../core/models';
import { PostCardComponent } from '../shared/post-card.component';
import { PostComposerComponent } from '../shared/post-composer.component';

@Component({
  selector: 'app-feed',
  imports: [PostCardComponent, PostComposerComponent],
  template: `
    <div class="page">
      <app-post-composer (created)="onCreated($event)" />

      @if (loading() && posts().length === 0) { <div class="spinner"></div> }

      @for (post of posts(); track post.id) {
        <app-post-card [post]="post"
                       (deleted)="onDeleted($event)"
                       (shared)="onCreated($event)" />
      } @empty {
        @if (!loading()) {
          <div class="empty-state card" style="padding: 40px">
            Your feed is empty. Add some friends to see their posts!
          </div>
        }
      }

      @if (hasMore()) {
        <button class="btn btn-light load-more" (click)="load()" [disabled]="loading()">
          {{ loading() ? 'Loading…' : 'Load more' }}
        </button>
      }
    </div>
  `,
  styles: `
    .load-more { width: 100%; padding: 12px; }
  `,
})
export class FeedComponent implements OnInit {
  private postService = inject(PostService);

  posts = signal<Post[]>([]);
  page = 0;
  hasMore = signal(false);
  loading = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.postService.getFeed(this.page).subscribe({
      next: res => {
        this.posts.update(list => [...list, ...res.items]);
        this.hasMore.set(res.hasMore);
        this.page++;
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onCreated(post: Post): void {
    this.posts.update(list => [post, ...list]);
  }

  onDeleted(postId: number): void {
    this.posts.update(list => list.filter(p => p.id !== postId));
  }
}

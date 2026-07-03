import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { PostService } from '../core/post.service';
import { Post } from '../core/models';
import { AvatarComponent } from './avatar.component';

@Component({
  selector: 'app-post-composer',
  imports: [FormsModule, AvatarComponent],
  template: `
    <div class="card composer">
      <div class="composer-top">
        @if (auth.currentUser(); as me) {
          <app-avatar [user]="me" [size]="40" />
        }
        <textarea rows="2" [placeholder]="placeholder()" [(ngModel)]="content"></textarea>
      </div>

      @if (imagePreview()) {
        <div class="preview-wrap">
          <img [src]="imagePreview()" alt="preview" />
          <button class="remove-img" (click)="removeImage()" title="Remove image">✕</button>
        </div>
      }
      @if (error()) { <div class="error-text">{{ error() }}</div> }

      <div class="composer-actions">
        <label class="btn btn-light">
          🖼️ Photo
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden
                 (change)="onFileSelected($event)" />
        </label>
        <button class="btn btn-primary" (click)="submit()"
                [disabled]="posting() || (!content.trim() && !imagePreview())">
          {{ posting() ? 'Posting…' : 'Post' }}
        </button>
      </div>
    </div>
  `,
  styles: `
    .composer { padding: 14px; }
    .composer-top { display: flex; gap: 10px; }
    textarea { border: none; background: var(--bg); border-radius: 18px; padding: 10px 14px; }
    textarea:focus { box-shadow: none; }
    .preview-wrap { position: relative; margin-top: 10px; }
    .preview-wrap img { max-height: 260px; max-width: 100%; border-radius: 8px; }
    .remove-img {
      position: absolute; top: 8px; left: 8px;
      background: rgba(0,0,0,0.6); color: #fff;
      width: 28px; height: 28px; border-radius: 50%;
    }
    .composer-actions {
      display: flex; justify-content: space-between; align-items: center;
      margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--divider);
    }
  `,
})
export class PostComposerComponent {
  auth = inject(AuthService);
  private postService = inject(PostService);

  placeholder = signal("What's on your mind?");
  created = output<Post>();

  content = '';
  imagePreview = signal<string | null>(null);
  posting = signal(false);
  error = signal('');

  private selectedFile: File | null = null;

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile = null;
    this.imagePreview.set(null);
  }

  submit(): void {
    if (this.posting()) return;
    this.posting.set(true);
    this.error.set('');

    const createPost = (imageUrl: string | null) =>
      this.postService.create({ content: this.content.trim(), imageUrl }).subscribe({
        next: post => {
          this.created.emit(post);
          this.content = '';
          this.removeImage();
          this.posting.set(false);
        },
        error: err => {
          this.error.set(err.error?.message ?? 'Could not create the post');
          this.posting.set(false);
        },
      });

    if (this.selectedFile) {
      this.postService.uploadImage(this.selectedFile).subscribe({
        next: res => createPost(res.url),
        error: err => {
          this.error.set(err.error?.message ?? 'Image upload failed');
          this.posting.set(false);
        },
      });
    } else {
      createPost(null);
    }
  }
}

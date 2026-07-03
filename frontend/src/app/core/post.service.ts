import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Comment, Page, Post } from './models';

@Injectable({ providedIn: 'root' })
export class PostService {
  private http = inject(HttpClient);

  getFeed(page: number) {
    return this.http.get<Page<Post>>('/api/posts/feed', { params: { page, size: 10 } });
  }

  getUserPosts(userId: number, page: number) {
    return this.http.get<Page<Post>>(`/api/posts/user/${userId}`, { params: { page, size: 10 } });
  }

  create(data: { content: string; imageUrl?: string | null; sharedPostId?: number | null }) {
    return this.http.post<Post>('/api/posts', data);
  }

  delete(postId: number) {
    return this.http.delete<void>(`/api/posts/${postId}`);
  }

  toggleLike(postId: number) {
    return this.http.post<{ liked: boolean; likeCount: number }>(`/api/posts/${postId}/like`, {});
  }

  getComments(postId: number) {
    return this.http.get<Comment[]>(`/api/posts/${postId}/comments`);
  }

  addComment(postId: number, content: string) {
    return this.http.post<Comment>(`/api/posts/${postId}/comments`, { content });
  }

  uploadImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>('/api/files', form);
  }
}

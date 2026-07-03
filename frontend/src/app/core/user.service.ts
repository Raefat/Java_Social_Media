import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Profile, User } from './models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);

  getProfile(userId: number) {
    return this.http.get<Profile>(`/api/users/${userId}`);
  }

  search(query: string) {
    return this.http.get<User[]>('/api/users/search', { params: { q: query } });
  }

  updateProfile(data: { fullName: string; bio: string | null; avatarUrl: string | null }) {
    return this.http.put<User>('/api/users/me', data);
  }
}

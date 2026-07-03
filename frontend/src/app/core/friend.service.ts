import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { FriendRequest, User } from './models';

@Injectable({ providedIn: 'root' })
export class FriendService {
  private http = inject(HttpClient);

  myFriends() {
    return this.http.get<User[]>('/api/friends');
  }

  friendsOf(userId: number) {
    return this.http.get<User[]>(`/api/friends/user/${userId}`);
  }

  pendingRequests() {
    return this.http.get<FriendRequest[]>('/api/friends/requests');
  }

  sendRequest(userId: number) {
    return this.http.post<void>(`/api/friends/request/${userId}`, {});
  }

  accept(friendshipId: number) {
    return this.http.post<void>(`/api/friends/accept/${friendshipId}`, {});
  }

  decline(friendshipId: number) {
    return this.http.delete<void>(`/api/friends/decline/${friendshipId}`);
  }

  unfriend(userId: number) {
    return this.http.delete<void>(`/api/friends/${userId}`);
  }
}

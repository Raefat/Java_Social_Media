export interface User {
  id: number;
  username: string;
  fullName: string;
  bio: string | null;
  avatarUrl: string | null;
}

export interface Profile {
  user: User;
  postCount: number;
  friendCount: number;
  friendshipStatus: 'SELF' | 'NONE' | 'FRIENDS' | 'PENDING_SENT' | 'PENDING_RECEIVED';
}

export interface Post {
  id: number;
  author: User;
  content: string;
  imageUrl: string | null;
  sharedPost: Post | null;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  likedByMe: boolean;
}

export interface Comment {
  id: number;
  author: User;
  content: string;
  createdAt: string;
}

export interface Message {
  id: number;
  senderId: number;
  recipientId: number;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface Conversation {
  partner: User;
  lastMessage: string;
  lastAt: string | null;
  unreadCount: number;
}

export interface FriendRequest {
  friendshipId: number;
  requester: User;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  hasMore: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Client } from '@stomp/stompjs';
import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { Conversation, Message } from './models';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private client: Client | null = null;

  /** Emits every message delivered to me or echoed back for my own sends. */
  readonly incoming$ = new Subject<Message>();
  readonly unreadCount = signal(0);

  connect(): void {
    if (this.client?.active || !this.auth.token) return;
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    this.client = new Client({
      brokerURL: `${protocol}://${location.host}/ws`,
      connectHeaders: { Authorization: `Bearer ${this.auth.token}` },
      reconnectDelay: 5000,
    });
    this.client.onConnect = () => {
      this.client!.subscribe('/user/queue/messages', frame => {
        const msg: Message = JSON.parse(frame.body);
        const me = this.auth.currentUser();
        if (me && msg.recipientId === me.id) {
          this.unreadCount.update(n => n + 1);
        }
        this.incoming$.next(msg);
      });
    };
    this.client.activate();
    this.refreshUnreadCount();
  }

  disconnect(): void {
    this.client?.deactivate();
    this.client = null;
  }

  send(recipientId: number, content: string): void {
    const body = JSON.stringify({ recipientId, content });
    if (this.client?.connected) {
      this.client.publish({ destination: '/app/chat.send', body });
    } else {
      // REST fallback; the echo still arrives via WebSocket once reconnected
      this.http.post<Message>('/api/chat/send', { recipientId, content })
        .subscribe(msg => this.incoming$.next(msg));
    }
  }

  conversations() {
    return this.http.get<Conversation[]>('/api/chat/conversations');
  }

  messages(userId: number) {
    return this.http.get<Message[]>(`/api/chat/messages/${userId}`);
  }

  refreshUnreadCount(): void {
    this.http.get<{ count: number }>('/api/chat/unread-count')
      .subscribe(res => this.unreadCount.set(res.count));
  }
}

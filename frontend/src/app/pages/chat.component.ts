import { AfterViewChecked, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ChatService } from '../core/chat.service';
import { FriendService } from '../core/friend.service';
import { UserService } from '../core/user.service';
import { Conversation, Message, User } from '../core/models';
import { AvatarComponent } from '../shared/avatar.component';
import { TimeAgoPipe } from '../shared/time-ago.pipe';

@Component({
  selector: 'app-chat',
  imports: [FormsModule, RouterLink, AvatarComponent, TimeAgoPipe],
  template: `
    <div class="chat-layout">
      <aside class="card">
        <h2>Chats</h2>
        @for (c of conversations(); track c.partner.id) {
          <button class="conv" [class.selected]="partner()?.id === c.partner.id"
                  (click)="openConversation(c.partner)">
            <app-avatar [user]="c.partner" [size]="44" />
            <div class="conv-info">
              <span class="conv-name">{{ c.partner.fullName }}</span>
              <span class="muted conv-last">{{ c.lastMessage }}</span>
            </div>
            @if (c.unreadCount > 0) { <span class="badge">{{ c.unreadCount }}</span> }
          </button>
        } @empty {
          <p class="muted empty-state">No conversations yet.<br/>
            <a routerLink="/friends" class="start-link">Message a friend</a> to get started.</p>
        }
      </aside>

      <main class="card">
        @if (partner(); as p) {
          <header class="thread-head">
            <a [routerLink]="['/profile', p.id]"><app-avatar [user]="p" [size]="40" /></a>
            <a class="thread-name" [routerLink]="['/profile', p.id]">{{ p.fullName }}</a>
          </header>

          <div class="messages" #scrollBox>
            @for (m of messages(); track m.id) {
              <div class="msg" [class.mine]="m.senderId === myId">
                <div class="msg-bubble">{{ m.content }}</div>
                <span class="muted msg-time">{{ m.createdAt | timeAgo }}</span>
              </div>
            }
          </div>

          <footer class="thread-input">
            <input placeholder="Aa" [(ngModel)]="draft" (keyup.enter)="send()" />
            <button class="btn btn-primary" (click)="send()" [disabled]="!draft.trim()">Send</button>
          </footer>
        } @else {
          <div class="empty-state" style="margin-top: 120px">
            Select a conversation to start chatting 💬
          </div>
        }
      </main>
    </div>
  `,
  styles: `
    .chat-layout {
      max-width: 1000px; margin: 0 auto;
      padding: calc(var(--navbar-h) + 16px) 16px 16px;
      display: grid; grid-template-columns: 320px 1fr; gap: 16px;
      height: calc(100vh - 16px);
    }
    @media (max-width: 700px) { .chat-layout { grid-template-columns: 1fr; } aside { display: none; } }
    aside { padding: 16px; overflow-y: auto; margin: 0; }
    aside h2 { margin-bottom: 12px; }
    .conv {
      display: flex; align-items: center; gap: 10px; width: 100%;
      padding: 10px; border-radius: 8px; text-align: left;
      &:hover { background: var(--hover); }
      &.selected { background: var(--primary-light); }
    }
    .conv-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .conv-name { font-weight: 600; }
    .conv-last { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .badge {
      background: var(--primary); color: #fff; font-size: 12px; font-weight: 700;
      min-width: 20px; height: 20px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; padding: 0 5px;
    }
    main { margin: 0; display: flex; flex-direction: column; overflow: hidden; }
    .thread-head {
      display: flex; align-items: center; gap: 10px;
      padding: 12px 16px; border-bottom: 1px solid var(--divider);
    }
    .thread-name { font-weight: 700; font-size: 17px; }
    .messages { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 2px; }
    .msg { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .msg.mine { flex-direction: row-reverse; }
    .msg-bubble {
      background: var(--divider); border-radius: 18px; padding: 8px 12px;
      max-width: 65%; word-wrap: break-word; white-space: pre-wrap;
    }
    .mine .msg-bubble { background: var(--primary); color: #fff; }
    .msg-time { font-size: 11px; }
    .thread-input {
      display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--divider);
    }
    .thread-input input { border-radius: 999px; background: var(--bg); border: none; }
    .start-link { color: var(--primary); font-weight: 600; }
  `,
})
export class ChatComponent implements OnInit, AfterViewChecked, OnDestroy {
  private chatService = inject(ChatService);
  private friendService = inject(FriendService);
  private userService = inject(UserService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);

  @ViewChild('scrollBox') scrollBox?: ElementRef<HTMLDivElement>;

  conversations = signal<Conversation[]>([]);
  partner = signal<User | null>(null);
  messages = signal<Message[]>([]);
  draft = '';

  private sub?: Subscription;
  private shouldScroll = false;

  get myId(): number {
    return this.auth.currentUser()?.id ?? -1;
  }

  ngOnInit(): void {
    this.chatService.connect();
    this.loadConversations();

    // deep link: /chat?user=<id> opens that conversation directly
    const requestedId = Number(this.route.snapshot.queryParamMap.get('user'));
    if (requestedId) {
      this.userService.getProfile(requestedId).subscribe(p => this.openConversation(p.user));
    }

    this.sub = this.chatService.incoming$.subscribe(msg => {
      const current = this.partner();
      if (current && (msg.senderId === current.id || msg.senderId === this.myId)) {
        this.messages.update(list => [...list, msg]);
        this.shouldScroll = true;
        if (msg.senderId === current.id) {
          // viewing the conversation counts as reading it
          this.chatService.messages(current.id).subscribe(() => this.chatService.refreshUnreadCount());
        }
      }
      this.loadConversations();
    });
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll && this.scrollBox) {
      this.scrollBox.nativeElement.scrollTop = this.scrollBox.nativeElement.scrollHeight;
      this.shouldScroll = false;
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  loadConversations(): void {
    this.chatService.conversations().subscribe(list => this.conversations.set(list));
  }

  openConversation(user: User): void {
    this.partner.set(user);
    this.chatService.messages(user.id).subscribe(list => {
      this.messages.set(list);
      this.shouldScroll = true;
      this.chatService.refreshUnreadCount();
      this.loadConversations();
    });
  }

  send(): void {
    const text = this.draft.trim();
    const to = this.partner();
    if (!text || !to) return;
    this.chatService.send(to.id, text);
    this.draft = '';
  }
}

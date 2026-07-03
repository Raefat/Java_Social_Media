import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { ChatService } from './core/chat.service';
import { NavbarComponent } from './shared/navbar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent],
  template: `
    @if (auth.isLoggedIn) {
      <app-navbar />
    }
    <router-outlet />
  `,
})
export class AppComponent implements OnInit {
  auth = inject(AuthService);
  private chat = inject(ChatService);

  ngOnInit(): void {
    if (this.auth.isLoggedIn) {
      this.auth.loadCurrentUser();
      this.chat.connect();
    }
  }
}

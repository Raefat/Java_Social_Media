import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login.component').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./pages/register.component').then(m => m.RegisterComponent) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./pages/feed.component').then(m => m.FeedComponent) },
      { path: 'profile/:id', loadComponent: () => import('./pages/profile.component').then(m => m.ProfileComponent) },
      { path: 'friends', loadComponent: () => import('./pages/friends.component').then(m => m.FriendsComponent) },
      { path: 'chat', loadComponent: () => import('./pages/chat.component').then(m => m.ChatComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];

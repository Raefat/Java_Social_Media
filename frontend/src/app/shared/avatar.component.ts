import { Component, computed, input } from '@angular/core';
import { User } from '../core/models';

const PALETTE = ['#1877f2', '#e91e63', '#9c27b0', '#009688', '#ff5722', '#3f51b5', '#795548', '#607d8b'];

/** User avatar: photo when available, otherwise colored initials. */
@Component({
  selector: 'app-avatar',
  template: `
    @if (user().avatarUrl) {
      <img [src]="user().avatarUrl" [alt]="user().fullName"
           [style.width.px]="size()" [style.height.px]="size()" />
    } @else {
      <div class="initials" [style.width.px]="size()" [style.height.px]="size()"
           [style.background]="color()" [style.fontSize.px]="size() / 2.4">
        {{ initials() }}
      </div>
    }
  `,
  styles: `
    :host { display: inline-block; line-height: 0; }
    img { border-radius: 50%; object-fit: cover; }
    .initials {
      border-radius: 50%;
      color: #fff;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      user-select: none;
    }
  `,
})
export class AvatarComponent {
  user = input.required<User>();
  size = input(40);

  initials = computed(() =>
    this.user().fullName.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join(''));

  color = computed(() => {
    let hash = 0;
    for (const ch of this.user().username) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
    return PALETTE[Math.abs(hash) % PALETTE.length];
  });
}

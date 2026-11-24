
import {
  Component,
  computed,
  inject
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class ProfilePage {
  private readonly auth = inject(AuthService);

  // Bejelentkezett felhasználó adatai
  readonly user = this.auth.user;

  // Megjelenítendő felhasználónév
  readonly displayName = computed(() => {
    return this.user()?.username ?? 'Felhasználó';
  });

  // Profilkép helyett monogram
  readonly initials = computed(() => {
    const username = this.user()?.username?.trim() ?? '';

    if (!username) {
      return '?';
    }

    const parts = username.split(/[\s_-]+/).filter(Boolean);

    if (parts.length >= 2) {
      return (
        parts[0].charAt(0) +
        parts[1].charAt(0)
      ).toUpperCase();
    }

    return username.substring(0, 2).toUpperCase();
  });

  // Szerepkör magyar megnevezése
  readonly roleLabel = computed(() => {
    const role = this.user()?.role;

    switch (role) {
      case 'ADMIN':
        return 'Adminisztrátor';

      case 'TECHNICIAN':
        return 'Karbantartó';

      case 'USER':
        return 'Felhasználó';

      default:
        return 'Ismeretlen';
    }
  });

  // Szerepkör leírása
  readonly roleDescription = computed(() => {
    switch (this.user()?.role) {
      case 'ADMIN':
        return 'Hozzáférés az intézmény és a felhasználók kezeléséhez.';

      case 'TECHNICIAN':
        return 'Hozzáférés a kiosztott karbantartási feladatokhoz.';

      case 'USER':
        return 'Hibabejelentések létrehozása és nyomon követése.';

      default:
        return 'Nincs elérhető szerepkörinformáció.';
    }
  });
}

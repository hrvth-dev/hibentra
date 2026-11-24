
import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { finalize } from 'rxjs';

import { AuthService } from '../../auth/auth.service';

import {
  AppUser,
  UserRole,
  CreateUserPayload,
  UpdateUserPayload
} from '../../models/api.models';

import { UserService } from '../../services/user.service';
import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './users.html',
  styleUrl: './users.css'
})
export class UsersPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);

  readonly auth = inject(AuthService);

  readonly users = signal<AppUser[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly success = signal('');

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly form = this.fb.group({
    username: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(40)
    ]),

    email: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(254)
    ]),

    password: this.fb.nonNullable.control(''),

    role: this.fb.nonNullable.control<UserRole>(
      'USER',
      Validators.required
    )
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set('');

    this.userService.list()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: response => {
          this.users.set(response.data.users);
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  startCreate(): void {
    this.editingId.set(null);

    this.form.reset({
      username: '',
      email: '',
      password: '',
      role: 'USER'
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  startEdit(user: AppUser): void {
    this.editingId.set(user.id);

    this.form.setValue({
      username: user.username,
      email: user.email,
      password: '',
      role: user.role
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  saveUser(): void {
    if (this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      this.error.set(
        'A felhasználónév vagy az e-mail-cím érvénytelen.'
      );

      return;
    }

    const values = this.form.getRawValue();
    const id = this.editingId();

    const username = values.username.trim();
    const email = values.email.trim().toLowerCase();

    if (username.length < 3 || !email) {
      this.error.set('Érvénytelen felhasználói adatok.');
      return;
    }

    // Új felhasználónál jelszó is szükséges.

    if (id === null) {
      const password = values.password;

      if (password.length < 12) {
        this.error.set('A jelszó legalább 12 karakter legyen.');
        return;
      }

      if (new TextEncoder().encode(password).length > 72) {
        this.error.set('A jelszó legfeljebb 72 bájt lehet.');
        return;
      }
    }

    // Saját adminisztrátori jogosultság ne változhasson.

    if (id !== null && id === this.auth.user()?.id) {
      const existing = this.users().find(user => user.id === id);

      if (existing && existing.role !== values.role) {
        this.error.set(
          'A saját adminisztrátori szerepkörödet nem módosíthatod.'
        );
        return;
      }
    }

    this.saving.set(true);
    this.error.set('');

    if (id === null) {
      const payload: CreateUserPayload = {
        username,
        email,
        password: values.password,
        role: values.role
      };

      this.userService.create(payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: () => {
            this.success.set('Felhasználó sikeresen létrehozva.');
            this.cancelForm();
            this.loadUsers();
          },
          error: error => {
            this.error.set(apiErrorMessage(error));
          }
        });

    } else {
      const payload: UpdateUserPayload = {
        username,
        email,
        role: values.role
      };

      this.userService.update(id, payload)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: () => {
            this.success.set('Felhasználó sikeresen frissítve.');
            this.cancelForm();
            this.loadUsers();
          },
          error: error => {
            this.error.set(apiErrorMessage(error));
          }
        });
    }
  }

  deactivateUser(user: AppUser): void {
    if (
      this.saving() ||
      !user.isActive ||
      user.id === this.auth.user()?.id
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Biztosan deaktiválod a(z) ${user.username} felhasználót?`
    );

    if (!confirmed) return;

    this.saving.set(true);
    this.error.set('');

    this.userService.deactivate(user.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.success.set(
            `A(z) ${user.username} felhasználó deaktiválva.`
          );

          this.loadUsers();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  roleLabel(role: UserRole): string {
    switch (role) {
      case 'ADMIN':
        return 'Adminisztrátor';

      case 'TECHNICIAN':
        return 'Karbantartó';

      case 'USER':
        return 'Felhasználó';
    }
  }
}


import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { RoomQrComponent } from '../room-qr/rooms-qr';

import { finalize } from 'rxjs';

import { AuthService } from '../../auth/auth.service';
import { Room, RoomPayload } from '../../models/api.models';
import { RoomService } from '../../services/room.service';
import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-rooms',
  standalone: true,
  imports: [ReactiveFormsModule, RoomQrComponent],
  templateUrl: './room.html',
  styleUrl: './room.css'
})
export class RoomsPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly roomService = inject(RoomService);

  readonly auth = inject(AuthService);

  readonly isAdmin = computed(
    () => this.auth.user()?.role === 'ADMIN'
  );

  readonly rooms = signal<Room[]>([]);
  readonly selectedRoom = signal<Room | null>(null);

  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly success = signal('');

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly form = this.fb.group({
    building: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(100)
    ]),
    roomNumber: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(20)
    ]),
    floor: this.fb.control<number | null>(null),
    description: this.fb.nonNullable.control('')
  });

  ngOnInit(): void {
    this.loadRooms();
  }

  loadRooms(): void {
    this.loading.set(true);
    this.error.set('');

    this.roomService.list()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: response => {
          this.rooms.set(response.data.rooms);
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  startCreate(): void {
    if (!this.isAdmin()) return;

    this.editingId.set(null);
    this.selectedRoom.set(null);
    this.form.reset({
      building: '',
      roomNumber: '',
      floor: null,
      description: ''
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  startEdit(room: Room): void {
    if (!this.isAdmin()) return;

    this.editingId.set(room.id);
    this.selectedRoom.set(null);

    this.form.setValue({
      building: room.building,
      roomNumber: room.roomNumber,
      floor: room.floor,
      description: room.description ?? ''
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  saveRoom(): void {
    if (!this.isAdmin() || this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Ellenőrizd a kötelező mezőket!');
      return;
    }

    const values = this.form.getRawValue();

    const data: RoomPayload = {
      building: values.building.trim(),
      roomNumber: values.roomNumber.trim(),
      floor: values.floor,
      description: values.description.trim() || null
    };

    if (!data.building || !data.roomNumber) {
      this.error.set('Az épület és a teremszám kötelező.');
      return;
    }

    if (
      data.floor !== null &&
      !Number.isInteger(data.floor)
    ) {
      this.error.set('Az emeletnek egész számnak kell lennie.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    const id = this.editingId();

    const request = id === null
      ? this.roomService.create(data)
      : this.roomService.update(id, data);

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.success.set(
            id === null
              ? 'Helyiség sikeresen létrehozva.'
              : 'Helyiség sikeresen módosítva.'
          );

          this.cancelForm();
          this.loadRooms();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  viewRoom(room: Room): void {
    this.error.set('');
    this.roomService.getById(room.id).subscribe({
      next: response => {
        this.selectedRoom.set(response.data.room);
      },
      error: error => {
        this.error.set(apiErrorMessage(error));
      }
    });
  }

  deactivateRoom(room: Room): void {
    if (!this.isAdmin() || this.saving() || !room.isActive) {
      return;
    }

    const confirmed = window.confirm(
      `Biztosan deaktiválod ezt a helyiséget: ` +
      `${room.building} – ${room.roomNumber}?`
    );

    if (!confirmed) return;

    this.saving.set(true);
    this.error.set('');

    this.roomService.deactivate(room.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedRoom.set(null);
          this.success.set('Helyiség sikeresen deaktiválva.');
          this.loadRooms();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }
}

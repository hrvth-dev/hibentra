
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

import { DatePipe } from '@angular/common';
import { finalize, forkJoin, of } from 'rxjs';

import { AuthService } from '../../auth/auth.service';

import {
  AppUser,
  Category,
  Room,
  Ticket,
  TicketPayload,
  TicketPriority,
  TicketStatus,
  STATUS_LABELS,
  PRIORITY_LABELS
} from '../../models/api.models';

import { RoomService } from '../../services/room.service';
import { CategoryService } from '../../services/category.service';
import { TicketService } from '../../services/ticket.service';
import { UserService } from '../../services/user.service';
import { apiErrorMessage } from '../shared/api-error'
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './tickets.html',
  styleUrl: './tickets.css'
})
export class TicketsPage implements OnInit {
  private readonly fb = inject(FormBuilder);

  private readonly ticketService = inject(TicketService);
  private readonly roomService = inject(RoomService);
  private readonly categoryService = inject(CategoryService);
  private readonly userService = inject(UserService);

  readonly auth = inject(AuthService);

  readonly isAdmin = computed(
    () => this.auth.user()?.role === 'ADMIN'
  );

  readonly tickets = signal<Ticket[]>([]);
  readonly rooms = signal<Room[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly technicians = signal<AppUser[]>([]);

  readonly selectedTicket = signal<Ticket | null>(null);

  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly success = signal('');

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly activeRooms = computed(
    () => this.rooms().filter(room => room.isActive)
  );

  readonly activeCategories = computed(
    () => this.categories().filter(category => category.isActive)
  );

  readonly form = this.fb.group({
    title: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(150)
    ]),

    description: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(5000)
    ]),

    roomId: this.fb.control<number | null>(
      null,
      Validators.required
    ),

    categoryId: this.fb.control<number | null>(
      null,
      Validators.required
    )
  });

  readonly statusLabels = STATUS_LABELS;
  readonly priorityLabels = PRIORITY_LABELS;

  ngOnInit(): void {
    this.loadData();
  }

  // ==================================
  // ADATOK BETÖLTÉSE
  // ==================================

  loadData(): void {
    this.loading.set(true);
    this.error.set('');

    const admin = this.isAdmin();

    forkJoin({
      tickets: this.ticketService.list(),
      rooms: this.roomService.list(),
      categories: this.categoryService.list(),
      users: admin ? this.userService.list() : of(null)
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ tickets, rooms, categories, users }) => {
          this.tickets.set(tickets.data.tickets);
          this.rooms.set(rooms.data.rooms);
          this.categories.set(categories.data.categories);

          const activeTechnicians = (users?.data.users ?? [])
            .filter(user =>
              user.role === 'TECHNICIAN' &&
              user.isActive
            );

          this.technicians.set(activeTechnicians);
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  // ==================================
  // HIBAJEGY LÉTREHOZÁSA
  // ==================================

  startCreate(): void {
    this.editingId.set(null);
    this.selectedTicket.set(null);

    this.form.reset({
      title: '',
      description: '',
      roomId: null,
      categoryId: null
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  // ==================================
  // HIBAJEGY MÓDOSÍTÁSA
  // ==================================

  canEditTicket(ticket: Ticket): boolean {
    const user = this.auth.user();

    if (!user) {
      return false;
    }

    // Admin minden nem lezárt hibajegyet szerkeszthet.
    if (user.role === 'ADMIN') {
      return ticket.status !== 'CLOSED';
    }

    // A felhasználó csak a saját, NEW állapotú hibajegyét szerkesztheti.
    return ticket.status === 'NEW' &&
      ticket.createdBy === user.id;
  }

  startEdit(ticket: Ticket): void {
    if (!this.canEditTicket(ticket)) return;

    this.editingId.set(ticket.id);
    this.selectedTicket.set(null);

    this.form.setValue({
      title: ticket.title,
      description: ticket.description,
      roomId: ticket.roomId,
      categoryId: ticket.categoryId
    });

    this.error.set('');
    this.success.set('');
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  // ==================================
  // POST / PUT
  // ==================================

  saveTicket(): void {
    if (this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Töltsd ki helyesen a hibabejelentő űrlapot!');
      return;
    }

    const values = this.form.getRawValue();

    if (
      typeof values.roomId !== 'number' ||
      typeof values.categoryId !== 'number'
    ) {
      this.error.set('Válassz helyiséget és kategóriát!');
      return;
    }

    const data: TicketPayload = {
      title: values.title.trim(),
      description: values.description.trim(),
      roomId: values.roomId,
      categoryId: values.categoryId
    };

    if (
      data.title.length < 5 ||
      data.description.length < 1
    ) {
      this.error.set('A cím vagy a leírás nem megfelelő.');
      return;
    }

    const id = this.editingId();

    const request = id === null
      ? this.ticketService.create(data)
      : this.ticketService.update(id, data);

    this.saving.set(true);
    this.error.set('');

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.success.set(
            id === null
              ? 'Hibajegy sikeresen létrehozva.'
              : 'Hibajegy sikeresen módosítva.'
          );

          this.cancelForm();
          this.loadData();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  // ==================================
  // GET /api/tickets/:id
  // ==================================

  viewTicket(ticket: Ticket): void {
    this.error.set('');

    this.ticketService.getById(ticket.id).subscribe({
      next: response => {
        this.selectedTicket.set(response.data.ticket);
      },
      error: error => {
        this.error.set(apiErrorMessage(error));
      }
    });
  }

  // ==================================
  // KARBANTARTÓ HOZZÁRENDELÉSE
  // ==================================

  canAssign(ticket: Ticket): boolean {
    return this.isAdmin() &&
      ['NEW', 'ASSIGNED'].includes(ticket.status);
  }

  assignTicket(ticket: Ticket, selectedValue: string): void {
    if (!this.canAssign(ticket) || this.saving()) return;

    const assignedTo = selectedValue === ''
      ? null
      : Number(selectedValue);

    if (
      assignedTo !== null &&
      (!Number.isSafeInteger(assignedTo) || assignedTo <= 0)
    ) {
      this.error.set('Érvénytelen karbantartói azonosító.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    this.ticketService.assign(ticket.id, assignedTo)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedTicket.set(null);
          this.success.set('Hibajegy hozzárendelése módosítva.');
          this.loadData();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
          this.loadData();
        }
      });
  }

  // ==================================
  // STÁTUSZ MÓDOSÍTÁSA
  // ==================================

  nextStatus(ticket: Ticket): TicketStatus | null {
    const user = this.auth.user();

    if (!user || !ticket.assignedTo) {
      return null;
    }

    const admin = user.role === 'ADMIN';

    const assignedTechnician =
      user.role === 'TECHNICIAN' &&
      ticket.assignedTo === user.id;

    if (!admin && !assignedTechnician) {
      return null;
    }

    switch (ticket.status) {
      case 'ASSIGNED':
        return 'IN_PROGRESS';

      case 'IN_PROGRESS':
        return 'RESOLVED';

      case 'RESOLVED':
        return admin ? 'CLOSED' : null;

      default:
        return null;
    }
  }

  statusActionLabel(ticket: Ticket): string {
    switch (this.nextStatus(ticket)) {
      case 'IN_PROGRESS':
        return 'Javítás megkezdése';

      case 'RESOLVED':
        return 'Megoldottnak jelölés';

      case 'CLOSED':
        return 'Lezárás';

      default:
        return '';
    }
  }

  changeStatus(ticket: Ticket): void {
    const status = this.nextStatus(ticket);

    if (!status || this.saving()) return;

    this.saving.set(true);
    this.error.set('');

    this.ticketService.updateStatus(ticket.id, status)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedTicket.set(null);
          this.success.set('Hibajegy állapota módosítva.');
          this.loadData();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  // ==================================
  // PRIORITÁS MÓDOSÍTÁSA
  // ==================================

  canChangePriority(ticket: Ticket): boolean {
    return this.isAdmin() && ticket.status !== 'CLOSED';
  }

  changePriority(ticket: Ticket, value: string): void {
    if (!this.canChangePriority(ticket) || this.saving()) {
      return;
    }

    const priorities: TicketPriority[] = [
      'LOW',
      'MEDIUM',
      'HIGH',
      'CRITICAL'
    ];

    if (!priorities.includes(value as TicketPriority)) {
      this.error.set('Érvénytelen prioritás.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    this.ticketService.updatePriority(
      ticket.id,
      value as TicketPriority
    )
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedTicket.set(null);
          this.success.set('Hibajegy prioritása módosítva.');
          this.loadData();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
          this.loadData();
        }
      });
  }

  // ==================================
  // HIBAJEGY TÖRLÉSE
  // ==================================

  deleteTicket(ticket: Ticket): void {
    if (!this.isAdmin() || this.saving()) {
      return;
    }

    const confirmed = window.confirm(
      `Biztosan törölni szeretnéd a(z) #${ticket.id} hibajegyet?`
    );

    if (!confirmed) {
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    this.ticketService.delete(ticket.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedTicket.set(null);

          this.success.set(
            `A(z) #${ticket.id} hibajegy sikeresen törölve.`
          );

          this.loadData();
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }


}

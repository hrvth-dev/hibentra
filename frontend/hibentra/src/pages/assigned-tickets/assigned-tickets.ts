
import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { finalize } from 'rxjs';

import { AuthService } from '../../auth/auth.service';
import {
  Ticket,
  TicketStatus,
  STATUS_LABELS,
  PRIORITY_LABELS
} from '../../models/api.models';

import { TicketService } from '../../services/ticket.service';
import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-assigned-tickets',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './assigned-tickets.html',
  styleUrl: './assigned-tickets.css'
})
export class AssignedTicketsPage implements OnInit {
  private readonly ticketService = inject(TicketService);

  readonly auth = inject(AuthService);

  readonly tickets = signal<Ticket[]>([]);
  readonly selectedTicket = signal<Ticket | null>(null);

  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly error = signal('');
  readonly success = signal('');

  readonly statusLabels = STATUS_LABELS;
  readonly priorityLabels = PRIORITY_LABELS;

  ngOnInit(): void {
    this.loadAssigned();
  }

  loadAssigned(): void {
    this.loading.set(true);
    this.error.set('');

    this.ticketService.getAssigned()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: response => {
          this.tickets.set(response.data.tickets);
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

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

    if (ticket.status === 'ASSIGNED') {
      return 'IN_PROGRESS';
    }

    if (ticket.status === 'IN_PROGRESS') {
      return 'RESOLVED';
    }

    if (ticket.status === 'RESOLVED' && admin) {
      return 'CLOSED';
    }

    return null;
  }

  actionLabel(ticket: Ticket): string {
    const next = this.nextStatus(ticket);

    switch (next) {
      case 'IN_PROGRESS':
        return 'Javítás megkezdése';

      case 'RESOLVED':
        return 'Megoldottnak jelölés';

      case 'CLOSED':
        return 'Hibajegy lezárása';

      default:
        return '';
    }
  }

  changeStatus(ticket: Ticket): void {
    const next = this.nextStatus(ticket);

    if (!next || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.error.set('');

    this.ticketService.updateStatus(ticket.id, next)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.selectedTicket.set(null);
          this.success.set('Hibajegy állapota sikeresen módosítva.');
          this.loadAssigned();
        },
        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }
}


import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { RouterLink, ActivatedRoute } from '@angular/router';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { finalize, forkJoin } from 'rxjs';

import {
  Room,
  Category,
  TicketPayload
} from '../../models/api.models';

import { RoomService } from '../../services/room.service';
import { CategoryService } from '../../services/category.service';
import { TicketService } from '../../services/ticket.service';

import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-qr-report',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './qr-report.html',
  styleUrl: './qr-report.css'
})
export class QrReportPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  private readonly roomService = inject(RoomService);
  private readonly categoryService = inject(CategoryService);
  private readonly ticketService = inject(TicketService);

  readonly room = signal<Room | null>(null);
  readonly categories = signal<Category[]>([]);

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly submitted = signal(false);

  readonly error = signal('');
  readonly success = signal('');

  readonly createdTicketId = signal<number | null>(null);


  readonly form = this.fb.group({
    title: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(150)
    ]),

    description: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(10)
    ]),

    categoryId: this.fb.control<number | null>(
      null,
      Validators.required
    )
  });

  ngOnInit(): void {
    this.loadRoomAndCategories();
  }


  loadRoomAndCategories(): void {
    this.loading.set(true);
    this.error.set('');
    this.room.set(null);
    this.categories.set([]);

    const rawRoomId =
      this.route.snapshot.paramMap.get('roomId');

    if (
      !rawRoomId ||
      !/^[1-9]\d*$/.test(rawRoomId)
    ) {
      this.error.set(
        'A QR-kód érvénytelen helyiségazonosítót tartalmaz.'
      );

      this.loading.set(false);
      return;
    }

    const roomId = Number(rawRoomId);

    if (!Number.isSafeInteger(roomId)) {
      this.error.set('Érvénytelen helyiségazonosító.');
      this.loading.set(false);
      return;
    }

    forkJoin({
      roomResponse: this.roomService.getById(roomId),
      categoryResponse: this.categoryService.list()
    })
      .pipe(
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: ({ roomResponse, categoryResponse }) => {
          const room = roomResponse.data.room;

          if (!room || !room.isActive) {
            this.error.set(
              'Ez a helyiség jelenleg nem fogad hibabejelentést.'
            );
            return;
          }

          this.room.set(room);

          this.categories.set(
            categoryResponse.data.categories.filter(
              category => category.isActive
            )
          );
        },

        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }


  submitReport(): void {
    if (this.submitting() || this.submitted()) {
      return;
    }

    const selectedRoom = this.room();

    if (!selectedRoom || !selectedRoom.isActive) {
      this.error.set(
        'Nem található érvényes, aktív helyiség.'
      );
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      this.error.set(
        'Kérlek, töltsd ki helyesen az összes kötelező mezőt!'
      );
      return;
    }

    const values = this.form.getRawValue();

    const selectedCategory = this.categories().find(
      category => category.id === values.categoryId
    );

    if (!selectedCategory) {
      this.error.set(
        'Válassz egy érvényes hibakategóriát!'
      );
      return;
    }

    const title = values.title.trim();
    const description = values.description.trim();

    if (title.length < 5 || description.length < 10) {
      this.error.set(
        'A cím legalább 5, a leírás legalább 10 karakter legyen.'
      );
      return;
    }


    const payload: TicketPayload = {
      title,
      description,
      roomId: selectedRoom.id,
      categoryId: selectedCategory.id
    };

    this.submitting.set(true);
    this.error.set('');
    this.success.set('');

    this.ticketService.create(payload)
      .pipe(
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: response => {
          this.submitted.set(true);

          this.createdTicketId.set(
            response.data.ticket.id
          );

          this.success.set(
            'A hibabejelentés sikeresen létrejött!'
          );

          this.form.reset({
            title: '',
            description: '',
            categoryId: null
          });
        },

        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }
}

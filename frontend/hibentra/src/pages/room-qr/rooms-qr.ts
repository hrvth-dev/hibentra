
import {
  Component,
  Input,
  inject,
  signal
} from '@angular/core';

import { finalize } from 'rxjs';

import { Room, RoomQrData} from '../../models/api.models';

import { RoomService } from '../../services/room.service';

import { apiErrorMessage } from '../shared/api-error';

@Component({
  selector: 'app-room-qr',
  standalone: true,
  templateUrl: './rooms-qr.html',
  styleUrl: './rooms-qr.css'
})
export class RoomQrComponent {
  @Input({ required: true }) room!: Room;

  private readonly roomService = inject(RoomService);

  readonly opened = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly qrData = signal<RoomQrData | null>(null);

  // ==================================
  // QR-KÓD BETÖLTÉSE
  // ==================================

  openQRCode(): void {
    if (!this.room.isActive) {
      this.error.set('Inaktív helyiséghez nem készíthető QR-kód.');
      return;
    }

    this.opened.set(true);
    this.loading.set(true);
    this.error.set('');
    this.qrData.set(null);

    this.roomService.getQRCode(this.room.id)
      .pipe(
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: response => {
          this.qrData.set(response.data);
        },

        error: error => {
          this.error.set(apiErrorMessage(error));
        }
      });
  }

  closeQRCode(): void {
    this.opened.set(false);
  }

  // ==================================
  // QR-KÓD PNG MENTÉSE
  // ==================================

  downloadQRCode(): void {
    const qr = this.qrData();

    if (!qr) return;

    const filename =
      `hibentra-terem-${qr.roomId}-qr.png`;

    const link = document.createElement('a');

    link.href = qr.qrCode;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // ==================================
  // QR-KÓD NYOMTATÁSA
  // ==================================

  printQRCode(): void {
    const qr = this.qrData();

    if (!qr) return;

    const printWindow = window.open(
      '',
      '_blank',
      'width=700,height=850'
    );

    if (!printWindow) {
      this.error.set(
        'A böngésző letiltotta a nyomtatási ablakot.'
      );
      return;
    }

    const doc = printWindow.document;

    doc.title = `Hibentra QR - ${qr.roomNumber}`;

    const style = doc.createElement('style');

    style.textContent = `
      body {
        margin: 0;
        padding: 40px;
        font-family: Arial, sans-serif;
        color: #172343;
        text-align: center;
      }

      h1 {
        margin-bottom: 10px;
        font-size: 30px;
      }

      h2 {
        font-size: 23px;
        margin: 20px 0 5px;
      }

      p {
        color: #596780;
        font-size: 15px;
        line-height: 1.6;
      }

      img {
        display: block;
        width: 340px;
        height: 340px;
        margin: 30px auto;
      }

      .url {
        font-size: 12px;
        overflow-wrap: anywhere;
      }

      .footer {
        margin-top: 30px;
        font-size: 13px;
        color: #6f7d92;
      }

      @page {
        size: A4;
        margin: 15mm;
      }
    `;

    doc.head.appendChild(style);

    const title = doc.createElement('h1');
    title.textContent = 'HIBENTRA';

    const subtitle = doc.createElement('h2');
    subtitle.textContent =
      `${qr.building} – ${qr.roomNumber}`;

    const description = doc.createElement('p');
    description.textContent =
      'Hibát észleltél ebben a helyiségben? ' +
      'Olvasd be a QR-kódot a bejelentéshez!';

    const image = doc.createElement('img');
    image.alt = 'Helyiség QR-kódja';

    const url = doc.createElement('p');
    url.className = 'url';
    url.textContent = qr.reportUrl;

    const footer = doc.createElement('p');
    footer.className = 'footer';
    footer.textContent =
      'Hibentra – Intézményi hibabejelentő rendszer';

    doc.body.append(
      title,
      subtitle,
      description,
      image,
      url,
      footer
    );

    image.onload = () => {
      printWindow.focus();
      printWindow.print();
    };

    image.onerror = () => {
      this.error.set('Nem sikerült előkészíteni a nyomtatást.');
      printWindow.close();
    };

    image.src = qr.qrCode;
  }
}


import {
  Component,
  OnDestroy,
  inject,
  signal
} from '@angular/core';

import { Router } from '@angular/router';
import type { Html5Qrcode } from 'html5-qrcode';

@Component({
  selector: 'app-qr-scanner',
  standalone: true,
  templateUrl: './qr-scanner.html',
  styleUrl: './qr-scanner.css'
})
export class QrScannerComponent implements OnDestroy {

  private readonly router = inject(Router);

  private readonly readerElementId =
    'hibentra-dashboard-qr-reader';

  private scanner: Html5Qrcode | null = null;
  private processingResult = false;

  readonly opened = signal(false);
  readonly busy = signal(false);
  readonly cameraRunning = signal(false);
  readonly cameraSupported = signal(false);

  readonly error = signal('');
  readonly manualUrl = signal('');

  // =========================================
  // FELUGRÓ ABLAK MEGNYITÁSA
  // =========================================

  open(): void {
    this.error.set('');
    this.manualUrl.set('');
    this.processingResult = false;

    // A kamerához HTTPS vagy localhost kell.
    this.cameraSupported.set(
      window.isSecureContext &&
      !!navigator.mediaDevices?.getUserMedia
    );

    this.opened.set(true);
  }

  // =========================================
  // FELUGRÓ ABLAK BEZÁRÁSA
  // =========================================

  async close(): Promise<void> {
    await this.stopCamera();

    if (this.scanner) {
      try {
        this.scanner.clear();
      } catch {
        // A scanner már lehet üres állapotban.
      }

      this.scanner = null;
    }

    this.error.set('');
    this.opened.set(false);
    this.processingResult = false;
  }

  // =========================================
  // QR-OLVASÓ PÉLDÁNY LÉTREHOZÁSA
  // =========================================

  private async getScanner(): Promise<Html5Qrcode> {
    if (this.scanner) {
      return this.scanner;
    }

    // Dinamikus import:
    // a böngészős könyvtárat csak használatkor
    // töltjük be, így SSR esetén sem próbál
    // szerveroldalon kamerát használni.
    const {
      Html5Qrcode,
      Html5QrcodeSupportedFormats
    } = await import('html5-qrcode');

    this.scanner = new Html5Qrcode(
      this.readerElementId,
      {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE
        ],
        verbose: false
      }
    );

    return this.scanner;
  }

  // =========================================
  // KAMERA ELINDÍTÁSA
  // =========================================

  async startCamera(): Promise<void> {
    if (
      this.busy() ||
      this.cameraRunning() ||
      this.processingResult
    ) {
      return;
    }

    if (!this.cameraSupported()) {
      this.error.set(
        'A böngészős kamerahasználathoz HTTPS szükséges. ' +
        'A jelenlegi HTTP-s helyi hálózaton használj ' +
        'képfeltöltést, vagy olvasd be a kódot a telefon Kamera alkalmazásával.'
      );

      return;
    }

    this.busy.set(true);
    this.error.set('');

    try {
      const scanner = await this.getScanner();

      await scanner.start(
        {
          facingMode: 'environment'
        },
        {
          fps: 10,
          qrbox: {
            width: 220,
            height: 220
          }
        },
        (decodedText: string) => {
          void this.handleDecodedText(decodedText);
        },
        () => {
          // Nem talált QR-kódot az adott képkockán.
          // Ez normális, nem jelenítünk meg hibát.
        }
      );

      this.cameraRunning.set(true);

      // Ha közben bezáródott a felület,
      // azonnal felszabadítjuk a kamerát.
      if (!this.opened()) {
        await this.stopCamera();
      }

    } catch (error) {
      console.error('[QR] Kamerahiba:', error);

      this.error.set(
        'Nem sikerült elindítani a kamerát. ' +
        'Ellenőrizd a kameraengedélyeket, ' +
        'vagy használd a képfeltöltést.'
      );

    } finally {
      this.busy.set(false);
    }
  }

  // =========================================
  // KAMERA LEÁLLÍTÁSA
  // =========================================

  async stopCamera(): Promise<void> {
    if (!this.scanner || !this.cameraRunning()) {
      return;
    }

    try {
      await this.scanner.stop();

    } catch (error) {
      console.warn('[QR] Kamera leállítási hiba:', error);

    } finally {
      this.cameraRunning.set(false);
    }
  }

  // =========================================
  // QR-KÓD FELISMERÉSE KÉPBŐL
  // =========================================

  async scanImage(event: Event): Promise<void> {
    if (this.busy() || this.processingResult) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    // Ugyanazt a fájlt később újra kiválaszthatjuk.
    input.value = '';

    if (!file.type.startsWith('image/')) {
      this.error.set(
        'Kérlek, képfájlt válassz!'
      );
      return;
    }

    this.busy.set(true);
    this.error.set('');

    try {
      // A fájlolvasás és az élő kamera
      // egyszerre nem használható.
      await this.stopCamera();

      const scanner = await this.getScanner();

      const decodedText = await scanner.scanFile(
        file,
        true
      );

      await this.handleDecodedText(decodedText);

    } catch (error) {
      console.error('[QR] Képfeldolgozási hiba:', error);

      if (!this.processingResult) {
        this.error.set(
          'Nem sikerült QR-kódot felismerni a képen. ' +
          'Próbálj élesebb, jól megvilágított képet!'
        );
      }

    } finally {
      this.busy.set(false);
    }
  }

  // =========================================
  // KÉZZEL MEGADOTT QR-LINK
  // =========================================

  onManualUrlChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.manualUrl.set(input.value);
  }

  openManualUrl(): void {
    void this.handleDecodedText(this.manualUrl());
  }

  // =========================================
  // QR-TARTALOM ELLENŐRZÉSE
  // =========================================

  private async handleDecodedText(
    decodedText: string
  ): Promise<void> {

    if (this.processingResult) {
      return;
    }

    const value = decodedText.trim();

    if (!value) {
      this.error.set('Nem adtál meg QR-kódos hivatkozást.');
      return;
    }

    let url: URL;

    try {
      url = new URL(value, window.location.origin);
    } catch {
      this.error.set(
        'A QR-kód nem tartalmaz érvényes webcímet.'
      );
      return;
    }

    // Csak a jelenlegi Hibentra alkalmazás
    // saját URL-jeit fogadjuk el.
    if (url.origin !== window.location.origin) {
      this.error.set(
        'A QR-kód másik webcímre mutat. ' +
        'Ellenőrizd a backend FRONTEND_URL beállítását, ' +
        'majd generáld újra a helyiség QR-kódját.'
      );
      return;
    }

    // Elvárt útvonal: /report/room/5
    const match = url.pathname.match(
      /^\/report\/room\/([1-9]\d*)\/?$/
    );

    if (!match) {
      this.error.set(
        'Ez nem Hibentra-helyiséghez tartozó QR-kód.'
      );
      return;
    }

    const roomId = Number(match[1]);

    if (!Number.isSafeInteger(roomId)) {
      this.error.set(
        'A QR-kód érvénytelen helyiségazonosítót tartalmaz.'
      );
      return;
    }

    // Ne navigáljunk többször ugyanarra
    // a beolvasásra.
    this.processingResult = true;
    this.error.set('');

    try {
      await this.stopCamera();

      const success = await this.router.navigate([
        '/report',
        'room',
        roomId
      ]);

      if (!success) {
        this.error.set(
          'Nem sikerült megnyitni a hibabejelentő oldalt.'
        );

        this.processingResult = false;
      }

    } catch (error) {
      console.error('[QR] Navigációs hiba:', error);

      this.error.set(
        'Hiba történt a hibabejelentő oldal megnyitásakor.'
      );

      this.processingResult = false;
    }
  }

  // =========================================
  // KOMPONENS MEGSZÜNTETÉSE
  // =========================================

  ngOnDestroy(): void {
    // Ha másik Angular-oldalra navigálunk,
    // a kamera nem maradhat bekapcsolva.
    void this.stopCamera();
  }
}

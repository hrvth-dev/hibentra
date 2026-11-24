import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (typeof error.error?.message === 'string') {
      return error.error.message;
    }

    if (error.status === 0) {
      return 'Nem érhető el a backend szerver.';
    }

    if (error.status === 401) {
      return 'A munkamenet érvénytelen. Jelentkezz be újra!';
    }

    if (error.status === 403) {
      return 'Nincs jogosultságod ehhez a művelethez.';
    }

    if (error.status === 404) {
      return 'A keresett adat nem található.';
    }

    return `Szerverhiba történt (HTTP ${error.status}).`;
  }

  return 'Váratlan hiba történt.';
}
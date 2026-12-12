import {
  Injectable,
  computed,
  inject,
  signal
} from '@angular/core';

import { HttpClient } from '@angular/common/http';

import {
  Observable,
  catchError,
  map,
  of,
  switchMap,
  tap,
  throwError
} from 'rxjs';

import { environment } from '../environments/environment.prod';

export type UserRole = 'USER' | 'TECHNICIAN' | 'ADMIN';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
}

interface LoginResponse {
  token?: string;
  data?: {
    token?: string;
  };
}

interface MeResponse {
  user?: User;
  data?: {
    user?: User;
  };
}

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload extends LoginPayload {
  username: string;
}

const TOKEN_KEY = 'hibentra_token';

const API_URL = `${environment.apiUrl}/api`;

function loadStoredToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const localToken = window.localStorage.getItem(TOKEN_KEY);

  if (localToken) {
    return localToken;
  }

  const sessionToken = window.sessionStorage.getItem(TOKEN_KEY);

  if (sessionToken) {
    window.localStorage.setItem(TOKEN_KEY, sessionToken);
    window.sessionStorage.removeItem(TOKEN_KEY);

    return sessionToken;
  }

  return null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly tokenState = signal<string | null>(
    loadStoredToken()
  );

  readonly user = signal<User | null>(null);

  readonly isAuthenticated = computed(
    () => !!this.tokenState() && !!this.user()
  );

  getToken(): string | null {
    return this.tokenState();
  }

  register(data: RegisterPayload): Observable<unknown> {
    return this.http.post(`${API_URL}/auth/register`, data);
  }

  login(data: LoginPayload): Observable<User> {
    return this.http
      .post<LoginResponse | null>(`${API_URL}/auth/login`, data)
      .pipe(
        switchMap(response => {
          const token =
            response?.token ?? response?.data?.token;

          if (!token) {
            return throwError(() =>
              new Error('A backend nem küldött JWT-tokent.')
            );
          }

          this.saveToken(token);

          return this.fetchMe().pipe(
            catchError(error => {
              this.logout();

              return throwError(() => error);
            })
          );
        })
      );
  }

  ensureUser(): Observable<User | null> {
    if (!this.getToken()) {
      return of(null);
    }

    if (this.user()) {
      return of(this.user());
    }

    return this.fetchMe().pipe(
      catchError(() => {
        this.logout();

        return of(null);
      })
    );
  }

  private fetchMe(): Observable<User> {
    return this.http
      .get<MeResponse | null>(`${API_URL}/users/me`)
      .pipe(
        map(response => {
          const user =
            response?.data?.user ?? response?.user;

          if (!user || !user.isActive) {
            throw new Error(
              'Érvénytelen vagy inaktív felhasználó.'
            );
          }

          return user;
        }),

        tap(user => {
          this.user.set(user);
        })
      );
  }

  private saveToken(token: string): void {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TOKEN_KEY, token);

      window.sessionStorage.removeItem(TOKEN_KEY);
    }

    this.tokenState.set(token);
  }

  logout(): void {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(TOKEN_KEY);
    }

    this.tokenState.set(null);
    this.user.set(null);
  }
}
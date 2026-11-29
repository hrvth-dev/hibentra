
import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import {
  catchError,
  map,
  of
} from 'rxjs';

import { AuthService } from '../auth/auth.service';



function safeReturnUrl(value: string | null): string {
  if (
    value &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/\\')
  ) {
    return value;
  }

  return '/dashboard';
}


export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const loginRedirect = () => router.createUrlTree(
    ['/auth'],
    {
      queryParams: {
        returnUrl: state.url
      }
    }
  );

  return auth.ensureUser().pipe(
    map(user => {
      return user ? true : loginRedirect();
    }),

    catchError(() => {
      return of(loginRedirect());
    })
  );
};



export const guestGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const destination = safeReturnUrl(
    route.queryParamMap.get('returnUrl')
  );

  return auth.ensureUser().pipe(
    map(user => {
      if (!user) {
        return true;
      }

      return router.parseUrl(destination);
    }),

    catchError(() => of(true))
  );
};



export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.ensureUser().pipe(
    map(user => {
      if (!user) {
        return router.createUrlTree(
          ['/auth'],
          {
            queryParams: {
              returnUrl: state.url
            }
          }
        );
      }

      if (user.role === 'ADMIN') {
        return true;
      }

      return router.createUrlTree(['/dashboard']);
    }),

    catchError(() => of(
      router.createUrlTree(['/auth'])
    ))
  );
};



export const staffGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.ensureUser().pipe(
    map(user => {
      if (!user) {
        return router.createUrlTree(
          ['/auth'],
          {
            queryParams: {
              returnUrl: state.url
            }
          }
        );
      }

      if (
        user.role === 'TECHNICIAN' ||
        user.role === 'ADMIN'
      ) {
        return true;
      }

      return router.createUrlTree(['/dashboard']);
    }),

    catchError(() => of(
      router.createUrlTree(['/auth'])
    ))
  );
};

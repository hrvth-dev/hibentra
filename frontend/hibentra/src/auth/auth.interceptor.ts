
import { inject } from '@angular/core';

import {
  HttpInterceptorFn
} from '@angular/common/http';

import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (
  req,
  next
) => {
  const auth = inject(AuthService);

  const token = auth.getToken();

  if (!token) {
    return next(req);
  }

  if (!req.url.startsWith('/api/')) {
    return next(req);
  }

  const authenticatedRequest = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(authenticatedRequest);
};

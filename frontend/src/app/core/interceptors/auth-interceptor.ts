import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('melodic_vault_token');

  if (
    !token ||
    req.url.includes('/api/auth/login') ||
    req.url.includes('/api/auth/registro')
  ) {
    return next(req);
  }

  const request = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(request);
};

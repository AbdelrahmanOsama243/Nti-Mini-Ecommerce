import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AUTH_TOKEN_KEY } from '../storage/guest-cart.storage';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiRequest =
    req.url === environment.apiUrl || req.url.startsWith(`${environment.apiUrl}/`);
  if (!isApiRequest) {
    return next(req);
  }

  let token: string | null = null;
  try {
    token = localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    token = null;
  }

  if (token && !req.headers.has('Authorization')) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
  return next(req);
};

import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { inject, Injector } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { filter, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = async (route, state): Promise<boolean | UrlTree> => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const injector = inject(Injector);

  if (!auth.restoreComplete()) {
    await firstValueFrom(
      toObservable(auth.restoreComplete, { injector }).pipe(
        filter((complete) => complete),
        take(1),
      ),
    );
  }

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  if (auth.role() === 'admin') {
    return true;
  }

  return router.createUrlTree(['/']);
};

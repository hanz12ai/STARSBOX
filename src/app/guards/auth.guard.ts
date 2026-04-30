import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { map, take, switchMap, from, of } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const firestore = inject(Firestore);
  const router = inject(Router);

  return authState(auth).pipe(
    take(1),
    switchMap(user => {
      if (!user) {
        return of(router.createUrlTree(['/auth']));
      }
      // Check if user is admin — admins must NOT use the mobile app
      return from(getDoc(doc(firestore, 'users', user.uid))).pipe(
        map(userDoc => {
          if (userDoc.exists() && userDoc.data()['role'] === 'admin') {
            // Sign out admin silently and redirect to home (landing page)
            auth.signOut();
            return router.createUrlTree(['/home']);
          }
          return true;
        })
      );
    })
  );
};

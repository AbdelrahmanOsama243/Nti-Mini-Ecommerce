import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { User, UpdateUser, UserListItem } from '../models/user.model';
import { ApiResponse } from '../models/api-response.model';
import { map } from 'rxjs';

type UserEnvelope<T> = ApiResponse<T> & {
  user?: T extends (infer Item)[] ? Item : T;
  users?: T extends unknown[] ? T : never;
};

@Injectable({ providedIn: 'root' })
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;
  private readonly http = inject(HttpClient);
  getMe() {
    return this.http.get<UserEnvelope<User>>(`${this.apiUrl}/me`).pipe(
      map((res) => ({ ...res, data: res.user ?? res.data })),
    );
  }
  updateMe(payload: UpdateUser) {
    return this.http.patch<UserEnvelope<User>>(`${this.apiUrl}/me`, payload).pipe(
      map((res) => ({ ...res, data: res.user ?? res.data })),
    );
  }

  // ---------- Admin user operations ----------

  getAllUsers() {
    return this.http.get<UserEnvelope<UserListItem[]>>(this.apiUrl).pipe(
      map((res) => ({ ...res, data: res.users ?? res.data })),
    );
  }

  getUserById(userId: string) {
    return this.http.get<UserEnvelope<User>>(`${this.apiUrl}/${userId}`).pipe(
      map((res) => ({ ...res, data: res.user ?? res.data })),
    );
  }
}

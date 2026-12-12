import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';

import {
  ApiResponse,
  AppUser,
  CreateUserPayload,
  UpdateUserPayload
} from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api/admin/users`;

  list() {
    return this.http.get<
      ApiResponse<{ users: AppUser[]; total: number }>
    >(this.api);
  }

  create(data: CreateUserPayload) {
    return this.http.post<
      ApiResponse<{ user: AppUser }>
    >(this.api, data);
  }

  update(id: number, data: UpdateUserPayload) {
    return this.http.put<
      ApiResponse<{ user: AppUser }>
    >(`${this.api}/${id}`, data);
  }

  deactivate(id: number) {
    return this.http.delete<
      ApiResponse<unknown>
    >(`${this.api}/${id}`);
  }
}
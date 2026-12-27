import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../environments/environment';

import {
  ApiResponse,
  Category,
  CategoryPayload
} from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api/category`;

  list() {
    return this.http.get<
      ApiResponse<{ categories: Category[]; total: number }>
    >(this.api);
  }

  getById(id: number) {
    return this.http.get<
      ApiResponse<{ category: Category }>
    >(`${this.api}/${id}`);
  }

  create(data: CategoryPayload) {
    return this.http.post<
      ApiResponse<{ category: Category }>
    >(this.api, data);
  }

  update(id: number, data: CategoryPayload) {
    return this.http.put<
      ApiResponse<{ category: Category }>
    >(`${this.api}/${id}`, data);
  }

  deactivate(id: number) {
    return this.http.delete<
      ApiResponse<unknown>
    >(`${this.api}/${id}`);
  }

   delete(id: number) {
    return this.http.delete<ApiResponse<unknown>>(
      `${this.api}/${id}/permanent`
    );
  }

}
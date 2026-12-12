import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../environments/environment';

import {
  ApiResponse,
  Room,
  RoomPayload,
  RoomQrData
} from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class RoomService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api/rooms`;

  list() {
    return this.http.get<
      ApiResponse<{ rooms: Room[]; total: number }>
    >(this.api);
  }

  getById(id: number) {
    return this.http.get<
      ApiResponse<{ room: Room }>
    >(`${this.api}/${id}`);
  }

  create(data: RoomPayload) {
    return this.http.post<
      ApiResponse<{ room: Room }>
    >(this.api, data);
  }

  update(id: number, data: RoomPayload) {
    return this.http.put<
      ApiResponse<{ room: Room }>
    >(`${this.api}/${id}`, data);
  }

  deactivate(id: number) {
    return this.http.delete<
      ApiResponse<unknown>
    >(`${this.api}/${id}`);
  }

  getQRCode(id: number) {
    return this.http.get<ApiResponse<RoomQrData>>(
      `${this.api}/${id}/qrcode`
    );
  }
}
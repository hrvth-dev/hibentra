import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../environments/environment';

import {
  ApiResponse,
  Ticket,
  TicketPayload,
  TicketStatus,
  TicketPriority
} from '../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api/ticket`;

  list() {
    return this.http.get<
      ApiResponse<{ tickets: Ticket[]; total: number }>
    >(this.api);
  }

  getAssigned() {
    return this.http.get<
      ApiResponse<{ tickets: Ticket[]; total: number }>
    >(`${this.api}/assigned`);
  }

  getById(id: number) {
    return this.http.get<
      ApiResponse<{ ticket: Ticket }>
    >(`${this.api}/${id}`);
  }

  create(data: TicketPayload) {
    return this.http.post<
      ApiResponse<{ ticket: Ticket }>
    >(this.api, data);
  }

  update(id: number, data: TicketPayload) {
    return this.http.put<
      ApiResponse<{ ticket: Ticket }>
    >(`${this.api}/${id}`, data);
  }

  assign(id: number, assignedTo: number | null) {
    return this.http.patch<
      ApiResponse<{ ticket: Ticket }>
    >(`${this.api}/${id}/assign`, {
      assignedTo
    });
  }

  updateStatus(id: number, status: TicketStatus) {
    return this.http.patch<
      ApiResponse<{ ticket: Ticket }>
    >(`${this.api}/${id}/status`, {
      status
    });
  }

  updatePriority(id: number, priority: TicketPriority) {
    return this.http.patch<
      ApiResponse<{ ticket: Ticket }>
    >(`${this.api}/${id}/priority`, {
      priority
    });
  }

delete(id: number) {
  return this.http.delete(`${this.api}/${id}`);
}

}
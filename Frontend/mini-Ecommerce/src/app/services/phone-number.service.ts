import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { PhoneNumber, CreatePhoneNumber, UpdatePhoneNumber } from '../models/phone-number.model';
import { ApiResponse } from '../models/api-response.model';

type PhoneNumberEnvelope<T> = ApiResponse<T> & {
  phoneNumbers?: PhoneNumber[];
  phoneNumber?: PhoneNumber;
};

@Injectable({ providedIn: 'root' })
export class PhoneNumberService {
  private apiUrl = `${environment.apiUrl}/phone-numbers`;
  private readonly http = inject(HttpClient);
  getPhoneNumbers() {
    return this.http.get<PhoneNumberEnvelope<PhoneNumber[]>>(this.apiUrl).pipe(
      map((res) => ({ ...res, data: res.phoneNumbers ?? res.data })),
    );
  }
  createPhoneNumber(payload: CreatePhoneNumber) {
    return this.http.post<PhoneNumberEnvelope<PhoneNumber>>(this.apiUrl, payload).pipe(
      map((res) => ({ ...res, data: res.phoneNumber ?? res.data })),
    );
  }
  updatePhoneNumber(id: string, payload: UpdatePhoneNumber) {
    return this.http.patch<PhoneNumberEnvelope<PhoneNumber>>(`${this.apiUrl}/${id}`, payload).pipe(
      map((res) => ({ ...res, data: res.phoneNumber ?? res.data })),
    );
  }
  setDefault(id: string) {
    return this.http.patch<PhoneNumberEnvelope<PhoneNumber>>(`${this.apiUrl}/${id}/default`, {}).pipe(
      map((res) => ({ ...res, data: res.phoneNumber ?? res.data })),
    );
  }
  deletePhoneNumber(id: string) {
    return this.http.delete<PhoneNumberEnvelope<PhoneNumber>>(`${this.apiUrl}/${id}`).pipe(
      map((res) => ({ ...res, data: res.phoneNumber ?? res.data })),
    );
  }
}

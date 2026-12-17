import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Address, CreateAddress, UpdateAddress } from '../models/address.model';
import { ApiResponse } from '../models/api-response.model';

type AddressEnvelope<T> = ApiResponse<T> & {
  addresses?: Address[];
  address?: Address;
};

@Injectable({ providedIn: 'root' })
export class AddressService {
  private apiUrl = `${environment.apiUrl}/addresses`;
  private readonly http = inject(HttpClient);
  getAddresses() {
    return this.http.get<AddressEnvelope<Address[]>>(this.apiUrl).pipe(
      map((res) => ({ ...res, data: res.addresses ?? res.data })),
    );
  }
  createAddress(payload: CreateAddress) {
    return this.http.post<AddressEnvelope<Address>>(this.apiUrl, payload).pipe(
      map((res) => ({ ...res, data: res.address ?? res.data })),
    );
  }
  updateAddress(id: string, payload: UpdateAddress) {
    return this.http.patch<AddressEnvelope<Address>>(`${this.apiUrl}/${id}`, payload).pipe(
      map((res) => ({ ...res, data: res.address ?? res.data })),
    );
  }
  setDefault(id: string) {
    return this.http.patch<AddressEnvelope<Address>>(`${this.apiUrl}/${id}/default`, {}).pipe(
      map((res) => ({ ...res, data: res.address ?? res.data })),
    );
  }
  deleteAddress(id: string) {
    return this.http.delete<AddressEnvelope<Address>>(`${this.apiUrl}/${id}`).pipe(
      map((res) => ({ ...res, data: res.address ?? res.data })),
    );
  }
}

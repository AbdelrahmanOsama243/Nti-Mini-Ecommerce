import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Address, CreateAddress } from '../../models/address.model';
import { PhoneNumber, CreatePhoneNumber } from '../../models/phone-number.model';
import { AddressService } from '../../services/address.service';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { PhoneNumberService } from '../../services/phone-number.service';
import { UserService } from '../../services/user.service';
import { ConfirmationDialogComponent } from '../../components/confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink, ConfirmationDialogComponent],
  templateUrl: './account.component.html',
  styleUrl: './account.component.css',
})
export class AccountComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly addressService = inject(AddressService);
  private readonly phoneService = inject(PhoneNumberService);
  private readonly orderService = inject(OrderService);
  private readonly auth = inject(AuthService);
  readonly currentUser = this.auth.currentUser;

  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);
  addresses = signal<Address[]>([]);
  phoneNumbers = signal<PhoneNumber[]>([]);
  orderCount = signal<number | null>(null);
  pendingContactRemoval = signal<{ type: 'address' | 'phone'; id: string } | null>(null);
  editingAddressId = signal<string | null>(null);
  editingPhoneId = signal<string | null>(null);

  profileForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: [{ value: '', disabled: true }, [Validators.required, Validators.email]],
  });
  addressForm = this.fb.group({
    address: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
  });
  addressEditForm = this.fb.group({
    address: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
  });
  phoneForm = this.fb.group({
    number: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{7,15}$/)]],
  });
  phoneEditForm = this.fb.group({
    number: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{7,15}$/)]],
  });

  ngOnInit(): void {
    this.loadAccount();
  }

  loadAccount(): void {
    this.loading.set(true);
    this.error.set(null);
    let remaining = 3;
    const finished = () => {
      remaining -= 1;
      if (remaining === 0) this.loading.set(false);
    };

    this.userService.getMe().subscribe({
      next: (res) => {
        const user = res.data;
        if (user) {
          this.profileForm.patchValue({ name: user.name, email: user.email });
          const currentUser = this.auth.currentUser();
          if (currentUser) this.auth.updateCurrentUser({ ...currentUser, ...user });
        }
        finished();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Could not load your profile.');
        finished();
      },
    });
    this.addressService.getAddresses().subscribe({
      next: (res) => {
        this.addresses.set(res.data ?? []);
        finished();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Could not load your addresses.');
        finished();
      },
    });
    this.phoneService.getPhoneNumbers().subscribe({
      next: (res) => {
        this.phoneNumbers.set(res.data ?? []);
        finished();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Could not load your phone numbers.');
        finished();
      },
    });
    this.orderService.getMyOrders(undefined, 1, 1).subscribe({
      next: (res) => this.orderCount.set(res.pagination?.total ?? 0),
      error: () => this.orderCount.set(null),
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid || this.saving()) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);
    this.userService.updateMe({ name: this.profileForm.controls.name.value?.trim() }).subscribe({
      next: (res) => {
        if (res.data) {
          const currentUser = this.auth.currentUser();
          if (currentUser) this.auth.updateCurrentUser({ ...currentUser, ...res.data });
          this.profileForm.patchValue({ name: res.data.name });
        }
        this.success.set('Your profile has been updated.');
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Could not update your profile.');
        this.saving.set(false);
      },
    });
  }

  addAddress(): void {
    if (this.addressForm.invalid || this.saving()) {
      this.addressForm.markAllAsTouched();
      return;
    }
    const payload: CreateAddress = { address: this.addressForm.controls.address.value?.trim() ?? '' };
    this.runMutation(this.addressService.createAddress(payload), 'Address saved.', () => this.addressForm.reset());
  }

  startEditAddress(address: Address): void {
    this.editingAddressId.set(address._id);
    this.addressEditForm.reset({ address: address.address });
    this.error.set(null);
  }

  cancelEditAddress(): void {
    this.editingAddressId.set(null);
    this.addressEditForm.reset();
  }

  saveAddress(addressId: string): void {
    if (this.addressEditForm.invalid || this.saving()) {
      this.addressEditForm.markAllAsTouched();
      return;
    }
    const address = this.addressEditForm.controls.address.value?.trim() ?? '';
    this.runMutation(
      this.addressService.updateAddress(addressId, { address }),
      'Address updated.',
      () => this.cancelEditAddress(),
    );
  }

  setDefaultAddress(id: string): void {
    this.runMutation(this.addressService.setDefault(id), 'Default address updated.');
  }

  deleteAddress(id: string): void {
    this.pendingContactRemoval.set({ type: 'address', id });
  }

  addPhone(): void {
    if (this.phoneForm.invalid || this.saving()) {
      this.phoneForm.markAllAsTouched();
      return;
    }
    const payload: CreatePhoneNumber = { number: this.phoneForm.controls.number.value?.trim() ?? '' };
    this.runMutation(this.phoneService.createPhoneNumber(payload), 'Phone number saved.', () => this.phoneForm.reset());
  }

  startEditPhone(phone: PhoneNumber): void {
    this.editingPhoneId.set(phone._id);
    this.phoneEditForm.reset({ number: phone.number });
    this.error.set(null);
  }

  cancelEditPhone(): void {
    this.editingPhoneId.set(null);
    this.phoneEditForm.reset();
  }

  savePhone(id: string): void {
    if (this.phoneEditForm.invalid || this.saving()) {
      this.phoneEditForm.markAllAsTouched();
      return;
    }
    const number = this.phoneEditForm.controls.number.value?.trim() ?? '';
    this.runMutation(
      this.phoneService.updatePhoneNumber(id, { number }),
      'Phone number updated.',
      () => this.cancelEditPhone(),
    );
  }

  setDefaultPhone(id: string): void {
    this.runMutation(this.phoneService.setDefault(id), 'Default phone number updated.');
  }

  deletePhone(id: string): void {
    this.pendingContactRemoval.set({ type: 'phone', id });
  }

  confirmRemoveSavedContact(): void {
    const pending = this.pendingContactRemoval();
    if (!pending || this.saving()) return;
    this.pendingContactRemoval.set(null);
    if (pending.type === 'address') {
      this.runMutation(this.addressService.deleteAddress(pending.id), 'Address removed.');
    } else {
      this.runMutation(this.phoneService.deletePhoneNumber(pending.id), 'Phone number removed.');
    }
  }

  cancelRemoveSavedContact(): void {
    this.pendingContactRemoval.set(null);
  }

  private runMutation<T>(request: import('rxjs').Observable<T>, message: string, done?: () => void): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);
    request.subscribe({
      next: () => {
        this.success.set(message);
        this.saving.set(false);
        done?.();
        this.refreshContacts();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'The change could not be saved.');
        this.saving.set(false);
      },
    });
  }

  private refreshContacts(): void {
    this.addressService.getAddresses().subscribe({
      next: (res) => this.addresses.set(res.data ?? []),
      error: (err) => this.error.set(err.error?.message || 'Could not refresh your addresses.'),
    });
    this.phoneService.getPhoneNumbers().subscribe({
      next: (res) => this.phoneNumbers.set(res.data ?? []),
      error: (err) => this.error.set(err.error?.message || 'Could not refresh your phone numbers.'),
    });
  }
}

import { Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-confirmation-dialog',
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.css',
})
export class ConfirmationDialogComponent implements OnDestroy {
  @Input() title = 'Are you sure?';
  @Input() message = '';
  @Input() confirmLabel = 'Confirm';
  @Input() cancelLabel = 'Cancel';
  @Input() destructive = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() dismissed = new EventEmitter<void>();
  @ViewChild('dialog') dialogRef?: ElementRef<HTMLDialogElement>;
  private emitted = false;

  ngAfterViewInit(): void {
    this.dialogRef?.nativeElement.showModal();
  }
  ngOnDestroy(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog?.open) dialog.close();
  }
  confirm(): void {
    this.emitted = true;
    this.dialogRef?.nativeElement.close();
    this.confirmed.emit();
  }
  dismiss(): void {
    this.emitted = true;
    this.dialogRef?.nativeElement.close();
    this.dismissed.emit();
  }
  onCancel(event: Event): void { event.preventDefault(); this.dismiss(); }
  onClose(): void { if (!this.emitted) this.dismissed.emit(); }
  backdropClick(event: MouseEvent): void {
    if (event.target === this.dialogRef?.nativeElement) this.dismiss();
  }
}

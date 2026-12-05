import { ChangeDetectionStrategy, Component, HostListener, computed, input, output } from '@angular/core';
import { BzIconComponent } from '../bz-icon/bz-icon.component';

export type ConfirmModalVariant = 'danger' | 'primary' | 'warning';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [BzIconComponent],
  templateUrl: './confirm-modal.component.html',
  styleUrl: './confirm-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmModalComponent {
  readonly open = input<boolean>(false);
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly confirmLabel = input<string>('Confirm');
  readonly cancelLabel = input<string>('Cancel');
  readonly variant = input<ConfirmModalVariant>('primary');
  readonly loading = input<boolean>(false);
  readonly confirmDisabled = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly confirmButtonClass = computed<string>(() => {
    switch (this.variant()) {
      case 'danger':
        return 'bz-btn bz-btn-danger';
      case 'warning':
      case 'primary':
      default:
        return 'bz-btn bz-btn-primary';
    }
  });

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    if (this.open() && !this.loading()) {
      this.cancelled.emit();
    }
  }

  protected onBackdropClick(): void {
    if (!this.loading()) {
      this.cancelled.emit();
    }
  }
}

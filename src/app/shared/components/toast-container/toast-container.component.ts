import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService, ToastType } from '../../../core/services/toast.service';
import { BzIconComponent, BzIconName } from '../bz-icon/bz-icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [BzIconComponent],
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);

  protected iconFor(type: ToastType): BzIconName {
    switch (type) {
      case 'success':
        return 'check-circle';
      case 'error':
      case 'warning':
        return 'alert-triangle';
      case 'info':
      default:
        return 'info';
    }
  }
}

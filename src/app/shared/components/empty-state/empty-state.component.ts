import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BzIconComponent, BzIconName } from '../bz-icon/bz-icon.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [BzIconComponent],
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly icon = input<BzIconName>('inbox');
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly actionLabel = input<string>('');
  readonly action = output<void>();
}

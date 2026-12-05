import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { BzIconName } from '../bz-icon/bz-icon.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [EmptyStateComponent],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTableComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly loading = input<boolean>(false);
  readonly isEmpty = input<boolean>(false);
  readonly emptyIcon = input<BzIconName>('inbox');
  readonly emptyTitle = input<string>('No records found');
  readonly emptyDescription = input<string>('Adjust your search or filters to view matching records.');
  readonly page = input<number>(1);
  readonly pageSize = input<number>(20);
  readonly totalCount = input<number>(0);

  readonly pageChange = output<number>();

  protected readonly totalPages = computed<number>(() => {
    const size = Math.max(1, this.pageSize());
    return Math.max(1, Math.ceil(this.totalCount() / size));
  });

  protected readonly rangeLabel = computed<string>(() => {
    const total = this.totalCount();
    if (total === 0) {
      return '0 results';
    }
    const start = (this.page() - 1) * this.pageSize() + 1;
    const end = Math.min(total, this.page() * this.pageSize());
    return `Showing ${start}–${end} of ${total}`;
  });

  protected goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages() || nextPage === this.page()) {
      return;
    }
    this.pageChange.emit(nextPage);
  }
}

import { Component, computed, inject, input, model } from '@angular/core';
import { APP_PAGINATION_DEFAULTS } from './consts/app-pagination.const';
import { AppPaginationService } from './services/app-pagination.service';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [],
  providers: [AppPaginationService],
  templateUrl: './app-pagination.component.html',
  styleUrl: './app-pagination.component.css',
})
export class AppPagination {
  private readonly paginationService = inject(AppPaginationService);

  readonly totalItems = input<number>(0);
  readonly pageSize = input<number>(APP_PAGINATION_DEFAULTS.pageSize);
  readonly itemLabel = input<string>(APP_PAGINATION_DEFAULTS.itemLabel);
  readonly maxVisiblePages = input<number>(
    APP_PAGINATION_DEFAULTS.maxVisiblePages,
  );
  readonly page = model<number>(1);

  readonly shouldRender = computed(
    () => this.totalItems() > Math.max(1, this.pageSize()),
  );

  readonly state = computed(() =>
    this.paginationService.computeState(
      this.totalItems(),
      this.page(),
      this.pageSize(),
      this.maxVisiblePages(),
    ),
  );

  goToPage(target: number): void {
    const { totalPages, currentPage } = this.state();
    const clamped = Math.max(1, Math.min(totalPages, target));
    if (clamped !== currentPage) {
      this.page.set(clamped);
    }
  }

  previous(): void {
    this.goToPage(this.state().currentPage - 1);
  }

  next(): void {
    this.goToPage(this.state().currentPage + 1);
  }
}

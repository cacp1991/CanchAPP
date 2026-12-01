import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'copCurrency',
  standalone: true,
})
export class CopCurrencyPipe implements PipeTransform {
  transform(
    value: number | string | null | undefined,
    compact = false,
  ): string {
    const amount = Number(value ?? 0);
    if (!Number.isFinite(amount)) {
      return compact ? '$0' : '$ 0';
    }
    const formatted = Math.round(amount)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return compact ? `$${formatted}` : `$ ${formatted}`;
  }
}

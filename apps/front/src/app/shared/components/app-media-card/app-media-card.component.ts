import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import type { AppMediaCardVariant } from './interfaz/app-media-card.interfaz';
import {
  APP_MEDIA_CARD_DEFAULTS,
  APP_MEDIA_CARD_VARIANTS,
} from './consts/app-media-card.const';
import { AppMediaCardService } from './services/app-media-card.service';

/**
 * Wrapper de p-card + p-tag para tarjetas de disciplinas, sedes, reservas, partidos y torneos.
 *
 * @example
 * <app-media-card variant="discipline" title="Pádel" imageUrl="assets/padel.jpg" badgeText="10 sedes" />
 */
@Component({
  selector: 'app-media-card',
  standalone: true,
  imports: [CardModule, TagModule],
  templateUrl: './app-media-card.component.html',
  styleUrl: './app-media-card.component.css',
  providers: [AppMediaCardService],
})
export class AppMediaCard {
  private readonly cardService = inject(AppMediaCardService);

  readonly variant = input<AppMediaCardVariant>('discipline');
  readonly title = input<string>('');
  readonly subtitle = input<string>(APP_MEDIA_CARD_DEFAULTS.subtitle);
  readonly imageUrl = input<string>(APP_MEDIA_CARD_DEFAULTS.imageUrl);
  readonly badgeText = input<string>(APP_MEDIA_CARD_DEFAULTS.badgeText);
  readonly badgeColor = input<string>(APP_MEDIA_CARD_DEFAULTS.badgeColor);
  readonly actionLabel = input<string>(APP_MEDIA_CARD_DEFAULTS.actionLabel);
  readonly eyebrow = input<string>(APP_MEDIA_CARD_DEFAULTS.eyebrow);
  readonly highlightText = input<string>(APP_MEDIA_CARD_DEFAULTS.highlightText);
  readonly badgeBgColor = input<string>(APP_MEDIA_CARD_DEFAULTS.badgeBgColor);
  readonly badgeTextColor = input<string>(
    APP_MEDIA_CARD_DEFAULTS.badgeTextColor,
  );
  readonly badgeBorderColor = input<string>(
    APP_MEDIA_CARD_DEFAULTS.badgeBorderColor,
  );
  readonly loading = input<boolean>(APP_MEDIA_CARD_DEFAULTS.loading);

  readonly onAction = model<boolean>(false);
  readonly actionClicked = output<void>();

  readonly imageLoaded = signal<boolean>(false);
  readonly imageError = signal<boolean>(false);

  readonly styles = computed(() =>
    this.cardService.resolveStyles({
      badgeColor: this.badgeColor(),
    }),
  );

  readonly resolvedImageUrl = computed(() =>
    this.cardService.resolveImageUrl({ imageUrl: this.imageUrl() }),
  );

  readonly showImageLoader = computed(
    () => !!this.resolvedImageUrl() && !this.imageLoaded() && !this.imageError(),
  );

  readonly hasAction = computed(() =>
    this.cardService.hasAction({ actionLabel: this.actionLabel() }),
  );

  constructor() {
    effect(() => {
      this.resolvedImageUrl();
      this.imageLoaded.set(false);
      this.imageError.set(false);
    });
  }

  onImageLoad(): void {
    this.imageLoaded.set(true);
  }

  onImageError(): void {
    this.imageError.set(true);
  }

  onCardAction(): void {
    this.onAction.set(true);
    this.actionClicked.emit();
  }

  resolveVariantColors(variant: AppMediaCardVariant): { badgeColor: string } {
    return APP_MEDIA_CARD_VARIANTS[variant];
  }
}

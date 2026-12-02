import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppMediaCard } from './app-media-card.component';

describe('AppMediaCard', () => {
  let fixture: ComponentFixture<AppMediaCard>;
  let component: AppMediaCard;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppMediaCard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render title and badge', () => {
    component.title = 'Pádel';
    component.badgeText = '10 sedes';
    component.badgeColor = '#A3E635';
    fixture.detectChanges();

    const title: HTMLElement = fixture.nativeElement.querySelector('.media-card-title');
    const badge: HTMLElement = fixture.nativeElement.querySelector('.media-card-badge');
    expect(title.textContent).toContain('Pádel');
    expect(badge.textContent).toContain('10 sedes');
  });

  it('should detect action when actionLabel is present', () => {
    component.actionLabel = 'Reservar';
    expect(component.hasAction()).toBeTrue();
  });

  it('should resolve variant colors', () => {
    const colors = component.resolveVariantColors('tournament');
    expect(colors.badgeColor).toBe('#3B82F6');
  });
});

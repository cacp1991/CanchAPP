import { describe, it, expect, beforeEach } from 'vitest';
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
    fixture.componentRef.setInput('title', 'Pádel');
    fixture.componentRef.setInput('badgeText', '10 sedes');
    fixture.componentRef.setInput('badgeColor', '#A3E635');
    fixture.detectChanges();

    const title: HTMLElement =
      fixture.nativeElement.querySelector('.media-card-title');
    const badge: HTMLElement =
      fixture.nativeElement.querySelector('.media-card-badge');
    expect(title.textContent).toContain('Pádel');
    expect(badge.textContent).toContain('10 sedes');
  });

  it('should detect action when actionLabel is present', () => {
    fixture.componentRef.setInput('actionLabel', 'Reservar');
    expect(component.hasAction()).toBe(true);
  });

  it('should resolve variant colors', () => {
    const colors = component.resolveVariantColors('tournament');
    expect(colors.badgeColor).toBe('#3B82F6');
  });
});

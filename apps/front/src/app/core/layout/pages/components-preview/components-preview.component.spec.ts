import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentsPreview } from './components-preview.component';

describe('ComponentsPreview', () => {
  let fixture: ComponentFixture<ComponentsPreview>;
  let component: ComponentsPreview;

  beforeEach(() => {
    fixture = TestBed.createComponent(ComponentsPreview);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render all 7 component wrappers', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('app-button')).toBeTruthy();
    expect(compiled.querySelector('app-form-field')).toBeTruthy();
    expect(compiled.querySelector('app-status-banner')).toBeTruthy();
    expect(compiled.querySelector('app-media-card')).toBeTruthy();
    expect(compiled.querySelector('app-slot-grid')).toBeTruthy();
    expect(compiled.querySelector('app-confirm-modal')).toBeTruthy();
    expect(compiled.querySelector('app-bottom-nav')).toBeTruthy();
  });

  it('should render title', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('CanchApp');
  });
});

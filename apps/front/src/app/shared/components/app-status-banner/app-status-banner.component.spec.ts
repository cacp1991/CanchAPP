import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppStatusBanner } from './app-status-banner.component';

describe('AppStatusBanner', () => {
  let fixture: ComponentFixture<AppStatusBanner>;
  let component: AppStatusBanner;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppStatusBanner);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render title and detail', () => {
    component.title = 'Reserva confirmada';
    component.detail = 'Tu cancha está lista';
    fixture.detectChanges();

    const title: HTMLElement = fixture.nativeElement.querySelector('.banner-title');
    const detail: HTMLElement = fixture.nativeElement.querySelector('.banner-detail');
    expect(title.textContent).toContain('Reserva confirmada');
    expect(detail.textContent).toContain('Tu cancha está lista');
  });

  it('should detect alert when accentColor is yellow', () => {
    component.accentColor = '#EAB308';
    expect(component.isAlert()).toBeTrue();
  });

  it('should emit onClose when close() is called', () => {
    spyOn(component.onClose, 'set');
    component.close();
    expect(component.onClose.set).toHaveBeenCalledWith(true);
  });
});

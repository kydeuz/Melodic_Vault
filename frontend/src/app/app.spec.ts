import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the brand and navigation links', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.brand')?.textContent).toContain('MELODIC');
    expect(compiled.querySelector('.brand')?.textContent).toContain('VAULT');
    expect(compiled.querySelector('.bottom-nav')?.textContent).toContain('Descubrir');
    expect(compiled.querySelector('.bottom-nav')?.textContent).toContain('Mi perfil');
  });
});

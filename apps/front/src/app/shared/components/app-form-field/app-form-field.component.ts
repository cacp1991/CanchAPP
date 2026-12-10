import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import {
  AbstractControl,
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import type { AppFormFieldType } from './interfaz/app-form-field.interfaz';
import { APP_FORM_FIELD_DEFAULTS } from './consts/app-form-field.const';
import { AppFormFieldService } from './services/app-form-field.service';

let nextFieldId = 0;

/**
 * Wrapper unificado de pInputText, p-password, p-inputnumber, p-datepicker y p-select.
 * Estandariza campos de formulario reactivos en toda la aplicación.
 *
 * @example
 * <app-form-field type="email" label="Correo electrónico" [control]="emailControl" />
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [
    InputTextModule,
    PasswordModule,
    DatePickerModule,
    SelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './app-form-field.component.html',
  styleUrl: './app-form-field.component.css',
  providers: [AppFormFieldService],
})
export class AppFormField {
  private readonly formFieldService = inject(AppFormFieldService);
  private readonly fallbackControl = new FormControl('');
  private readonly controlStateTick = signal(0);

  readonly fieldId = `app-form-field-${nextFieldId++}`;

  readonly type = input<AppFormFieldType>('text');
  readonly label = input<string>('');
  readonly control = input<AbstractControl | FormControl | null | undefined>(
    undefined,
  );
  readonly accentColor = input<string>(APP_FORM_FIELD_DEFAULTS.accentColor);
  readonly minDate = input<string>(APP_FORM_FIELD_DEFAULTS.minDate);
  readonly options = input<Array<{ label: string; value: unknown }>>(
    APP_FORM_FIELD_DEFAULTS.options,
  );
  readonly errorMap = input<Record<string, string>>(
    APP_FORM_FIELD_DEFAULTS.errorMap,
  );
  readonly placeholder = input<string>(APP_FORM_FIELD_DEFAULTS.placeholder);
  readonly icon = input<string>(APP_FORM_FIELD_DEFAULTS.icon);
  readonly rounded = input<boolean>(APP_FORM_FIELD_DEFAULTS.rounded);
  readonly autocomplete = input<string>(APP_FORM_FIELD_DEFAULTS.autocomplete);
  readonly dateFormat = input<string>(APP_FORM_FIELD_DEFAULTS.dateFormat);
  readonly loading = input<boolean>(APP_FORM_FIELD_DEFAULTS.loading);
  readonly skeleton = input<boolean>(APP_FORM_FIELD_DEFAULTS.skeleton);

  readonly valueChange = model<unknown>(undefined);

  constructor() {
    effect((onCleanup) => {
      const ctrl = this.control();
      if (!ctrl) return;
      this.controlStateTick.update((n) => n + 1);
      const sub = ctrl.events.subscribe(() => {
        this.controlStateTick.update((n) => n + 1);
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  /** FormControl tipado para el template */
  readonly formControl = computed(
    () =>
      (this.control() as FormControl | null | undefined) ??
      this.fallbackControl,
  );

  readonly inputHtmlType = computed(() => {
    const t = this.type();
    if (t === 'number') return 'number';
    if (t === 'email') return 'email';
    return 'text';
  });

  readonly resolvedPlaceholder = computed(() =>
    this.formFieldService.resolvePlaceholder({
      type: this.type(),
      placeholder: this.placeholder(),
    }),
  );

  readonly requiresMinDate = computed(() =>
    this.formFieldService.requiresMinDate({ type: this.type() }),
  );

  readonly minDateValue = computed(() => {
    const d = this.minDate();
    return d ? new Date(d) : null;
  });

  readonly showError = computed<boolean>(() => {
    this.controlStateTick();
    const ctrl = this.control();
    return !!ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched);
  });

  readonly errorText = computed<string>(() => {
    this.controlStateTick();
    const ctrl = this.control();
    if (!ctrl?.errors) return '';
    const errorKey = Object.keys(ctrl.errors)[0];
    return this.resolveErrorMessage(errorKey);
  });

  onValueChange(value: unknown): void {
    this.valueChange.set(value);
  }

  resolveErrorMessage(errorKey: string): string {
    return this.formFieldService.resolveErrorMessage(
      { errorMap: this.errorMap() },
      errorKey,
    );
  }
}

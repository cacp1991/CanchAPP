import { Component, input, model, computed } from '@angular/core';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type {
  AppFormFieldInputs,
  AppFormFieldOutputs,
  AppFormFieldType,
} from './interfaz/app-form-field.interfaz';
import { APP_FORM_FIELD_DEFAULTS, APP_FORM_FIELD_PLACEHOLDERS } from './consts/app-form-field.const';
import { AppFormFieldService } from './services/app-form-field.service';

/**
 * Wrapper unificado de pInputText, p-password, p-inputnumber, p-datepicker y p-select.
 * Estandariza campos de formulario reactivos en toda la aplicación.
 *
 * @example
 * <app-form-field type="text" label="Correo electrónico" [control]="emailControl" />
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [InputTextModule, PasswordModule, DatePickerModule, SelectModule, ReactiveFormsModule],
  templateUrl: './app-form-field.component.html',
  styleUrl: './app-form-field.component.css',
  providers: [AppFormFieldService],
})
export class AppFormField {
  private readonly formFieldService = new AppFormFieldService();

  readonly type = input<AppFormFieldType>('text');
  readonly label = input<string>('');
  readonly control = input<unknown>(undefined);
  readonly accentColor = input<string>(APP_FORM_FIELD_DEFAULTS['accentColor']);
  readonly minDate = input<string>(APP_FORM_FIELD_DEFAULTS['minDate']);
  readonly options = input<Array<{ label: string; value: unknown }>>(
    APP_FORM_FIELD_DEFAULTS['options']
  );
  readonly errorMap = input<Record<string, string>>(APP_FORM_FIELD_DEFAULTS['errorMap']);

  readonly valueChange = model<unknown>(undefined);

  /** FormControl tipado para el template */
  readonly formControl = computed(() => this.control() as unknown as FormControl);

  readonly placeholder = computed(() =>
    this.formFieldService.resolvePlaceholder({ type: this.type() })
  );

  readonly requiresMinDate = computed(() =>
    this.formFieldService.requiresMinDate({ type: this.type() })
  );

  readonly minDateValue = computed(() => {
    const d = this.minDate();
    return d ? new Date(d) : null;
  });

  readonly showError = computed<boolean>(() => {
    const ctrl = this.control() as any;
    return !!ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched);
  });

  readonly errorText = computed<string>(() => {
    const ctrl = this.control() as any;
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
      errorKey
    );
  }
}

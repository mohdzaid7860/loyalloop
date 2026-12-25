import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { isValidMobileNumber } from './loyalty-logic';

export function mobileValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value) {
      return null;
    }
    return isValidMobileNumber(String(value)) ? null : { invalidMobile: true };
  };
}

export function hexColorValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value) {
      return null;
    }
    return /^#[0-9A-Fa-f]{6}$/.test(String(value)) ? null : { invalidColor: true };
  };
}

export function passwordMatchValidator(passwordField: string, confirmField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get(passwordField)?.value;
    const confirm = group.get(confirmField)?.value;
    if (!password || !confirm) {
      return null;
    }
    return password === confirm ? null : { passwordMismatch: true };
  };
}

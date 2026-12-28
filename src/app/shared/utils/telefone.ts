import { AbstractControl, ValidationErrors } from '@angular/forms';

/** DDD e número, com ou sem o código do país. A pontuação é livre. */
export function telefoneComDdd(controle: AbstractControl): ValidationErrors | null {
  const digitos = String(controle.value ?? '').replace(/\D/g, '').length;
  return digitos >= 10 && digitos <= 13 ? null : { telefone: true };
}

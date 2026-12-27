import { Injectable } from '@nestjs/common';
import { agoraNoBrasil, diaISO, jaPassou } from '../common/datas';
import { IValidationService } from './types';

const DURACAO_MAXIMA = 10 * 60;

@Injectable()
export class ValidationService implements IValidationService {
  isValidPhoneNumber(phoneNumber: string): boolean {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      return false;
    }

    const phoneRegex = /^\d{10,15}$/;
    return phoneRegex.test(phoneNumber.replace(/\D/g, ''));
  }

  isValidTime(time: string): boolean {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    return timeRegex.test(time);
  }

  isBusinessHours(time: string): boolean {
    const [hours] = time.split(':').map(Number);
    return hours >= 8 && hours <= 17;
  }

  isValidDate(date: string): boolean {
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!dateRegex.test(date)) return false;

    const [day, month, year] = date.split('/').map(Number);
    const dateObj = new Date(year, month - 1, day);
    return (
      dateObj.getDate() === day &&
      dateObj.getMonth() === month - 1 &&
      dateObj.getFullYear() === year
    );
  }

  isFutureDate(date: string): boolean {
    return diaISO(date) >= agoraNoBrasil().dia;
  }

  isPastTime(date: string, time: string): boolean {
    return jaPassou(diaISO(date), time);
  }

  endsSameDay(time: string, duration: number): boolean {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes + duration < 24 * 60;
  }

  isValidName(name: string): boolean {
    return name.length >= 2 && name.length <= 100;
  }

  isValidService(service: string): boolean {
    return service.length >= 2 && service.length <= 200;
  }

  /** Aceita 30, 30m, 30 minutos, 1h, 2 horas e 1h30. O resto é recusado. */
  parseDuration(input: string): number | null {
    const partes = input
      .trim()
      .toLowerCase()
      .match(
        /^(?:(\d{1,2})\s*(?:h|hora|horas)\s*)?(?:(\d{1,3})\s*(?:m|min|minuto|minutos)?)?$/,
      );
    if (!partes) return null;

    const minutos = Number(partes[1] ?? 0) * 60 + Number(partes[2] ?? 0);
    return minutos > 0 && minutos <= DURACAO_MAXIMA ? minutos : null;
  }
}

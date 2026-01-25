import { Injectable } from '@nestjs/common';
import { IValidationService } from './types';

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
    const [day, month, year] = date.split('/').map(Number);
    const inputDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return inputDate >= today;
  }

  isValidName(name: string): boolean {
    return name.length >= 2 && name.length <= 100;
  }

  isValidService(service: string): boolean {
    return service.length >= 2 && service.length <= 200;
  }

  parseDuration(input: string): number | null {
    if (!input || typeof input !== 'string') {
      return null;
    }

    const trimmed = input.trim().toLowerCase();

    if (trimmed.endsWith('h')) {
      const hours = parseInt(trimmed.replace('h', ''));
      if (!isNaN(hours) && hours > 0) {
        return hours * 60;
      }
    }

    if (trimmed.endsWith('m') || trimmed.endsWith('min')) {
      const minutes = parseInt(trimmed.replace(/m(in)?$/, ''));
      if (!isNaN(minutes) && minutes > 0) {
        return minutes;
      }
    }

    const minutes = parseInt(trimmed);
    if (!isNaN(minutes) && minutes > 0) {
      return minutes;
    }

    return null;
  }
}

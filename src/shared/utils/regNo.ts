import { z } from 'zod';

import { brand, regNoPattern } from '@/core/config';

// "ka 01-ab 1234" -> "KA01AB1234", the form that is checked, compared and sent.
export const cleanRegNo = (value: string) => value.replace(/[\s.-]/g, '').toUpperCase();

export const regNoSchema = z
  .string()
  .trim()
  .min(1, 'Registration number is required')
  .refine(value => value === '' || regNoPattern.test(cleanRegNo(value)), {
    message: `Invalid registration number. Example: ${brand.regNoPlaceholder}`,
  });

import { cleanRegNo, regNoSchema } from '@/shared/utils/regNo';

const valid = (value: string) => regNoSchema.safeParse(value).success;

describe('vehicle registration number', () => {
  it.each([
    'KA01AB1234',
    'ka 01 ab 1234',
    'TS-09-AB-1234',
    'DL3CAB1234',
    'MH121234',
    '22BH1234AA',
    'T0126KA1234AB',
  ])('accepts %s', value => {
    expect(valid(value)).toBe(true);
  });

  it.each([
    'KA01',
    'ABCDEF',
    '123456',
    'XX01AB1234',
    'KA01AB123',
    'KA01AB12345',
    'KA01AB1234 X',
    '@@@@@@',
  ])('rejects %s', value => {
    expect(valid(value)).toBe(false);
  });

  it('is sent in capitals without spaces or dashes', () => {
    expect(cleanRegNo(' ka 01-ab 1234 ')).toBe('KA01AB1234');
  });
});

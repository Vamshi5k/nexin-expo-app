import clientBrandConfig from '@brand/brand.config';
import { resolveAppEnv, resolveEnv } from '@brand/env';
import { BrandSchema, findPlaceholders, parseBrand } from '@brand/schema';

import brandConfig from '../fixtures/brand.config';

describe('brand schema', () => {
  it('accepts the committed brand config', () => {
    expect(BrandSchema.safeParse(clientBrandConfig).success).toBe(true);
  });

  it('applies defaults for omitted optional values', () => {
    const { fontFamily, locale, currency, features, ...rest } = brandConfig;
    void fontFamily;
    void locale;
    void currency;
    void features;
    const parsed = parseBrand(rest);
    expect(parsed.fontFamily).toBe('Inter');
    expect(parsed.locale).toBe('en-IN');
    expect(parsed.currency).toEqual({ code: 'INR', symbol: '₹' });
    expect(parsed.features).toEqual({ fleet: false, coupons: false });
  });

  it('derives apiAppName from appName and defaults the phone display values', () => {
    const { apiAppName, phoneCountryCode, phonePlaceholder, ...rest } = brandConfig;
    void apiAppName;
    void phoneCountryCode;
    void phonePlaceholder;
    const parsed = parseBrand({ ...rest, appName: 'Acme Charge Go' });
    expect(parsed.apiAppName).toBe('AcmeChargeGo');
    expect(parsed.phoneCountryCode).toBe('+91');
    expect(parsed.phonePlaceholder).toBe('9876543210');
  });

  it('keeps Cruze EV apiAppName as the old app sends it', () => {
    expect(parseBrand(brandConfig).apiAppName).toBe('CruzeEV');
  });

  it('rejects a malformed phone country code', () => {
    expect(() => parseBrand({ ...brandConfig, phoneCountryCode: '91' })).toThrow(
      /phoneCountryCode/,
    );
  });

  it('requires a positive whole androidVersionCode, with no default', () => {
    const { androidVersionCode, ...rest } = brandConfig;
    void androidVersionCode;
    expect(() => parseBrand(rest)).toThrow(/androidVersionCode/);
    for (const bad of [0, -1, 6.5, '6']) {
      expect(() => parseBrand({ ...brandConfig, androidVersionCode: bad })).toThrow(
        /androidVersionCode/,
      );
    }
    expect(parseBrand({ ...brandConfig, androidVersionCode: 6 }).androidVersionCode).toBe(6);
  });

  it('rejects a bad hex colour', () => {
    const bad = { ...brandConfig, colors: { ...brandConfig.colors, primary: 'teal' } };
    expect(() => parseBrand(bad)).toThrow(/colors\.primary/);
  });

  it('rejects a missing connector status colour', () => {
    const { Unknown, ...connectorColors } = brandConfig.connectorColors;
    void Unknown;
    expect(BrandSchema.safeParse({ ...brandConfig, connectorColors }).success).toBe(false);
  });

  it('finds CHANGE_ME placeholders with their paths', () => {
    const withPlaceholder = {
      ...brandConfig,
      appName: 'CHANGE_ME',
      deepLinkDomains: ['ok.com', 'CHANGE_ME.com'],
    };
    expect(findPlaceholders(withPlaceholder)).toEqual(['appName', 'deepLinkDomains.1']);
    expect(findPlaceholders(brandConfig)).toEqual([]);
  });
});

describe('brand env', () => {
  it('defaults to development and rejects unknown envs', () => {
    expect(resolveAppEnv(undefined)).toBe('development');
    expect(() => resolveAppEnv('prod')).toThrow(/Unknown APP_ENV/);
  });

  it('lets build env vars override hosts and token', () => {
    const env = resolveEnv('staging', { API_HOST: 'http://localhost:8080/', CLIENT_TOKEN: 't' });
    expect(env.apiHost).toBe('http://localhost:8080');
    expect(env.clientToken).toBe('t');
  });
});

describe('appearance', () => {
  it("defaults to 'system' and rejects unknown values", () => {
    const { appearance, ...rest } = brandConfig;
    void appearance;
    expect(parseBrand(rest).appearance).toBe('system');
    expect(BrandSchema.safeParse({ ...brandConfig, appearance: 'auto' }).success).toBe(false);
  });
});

describe('mapStyle', () => {
  it("defaults to 'default' and rejects unknown values", () => {
    const { mapStyle, ...rest } = brandConfig;
    void mapStyle;
    expect(parseBrand(rest).mapStyle).toBe('default');
    expect(BrandSchema.safeParse({ ...brandConfig, mapStyle: 'sepia' }).success).toBe(false);
  });

  it('is grayscale for Cruze EV', () => {
    expect(parseBrand(brandConfig).mapStyle).toBe('grayscale');
  });
});

describe('accentText', () => {
  it('keeps an explicit accentText', () => {
    expect(parseBrand(brandConfig).colors.accentText).toBe(brandConfig.colors.accentText);
  });

  it('derives accentText from primary when omitted', () => {
    const { accentText, ...colors } = brandConfig.colors;
    void accentText;
    const derived = parseBrand({ ...brandConfig, colors }).colors.accentText;
    expect(derived).toMatch(/^#[0-9A-F]{6}$/);
    expect(derived).not.toBe(brandConfig.colors.primary);
  });
});

describe('money fields', () => {
  it('carry the rupee unit in their names', () => {
    const parsed = parseBrand(brandConfig);
    expect(Object.keys(parsed)).toEqual(
      expect.arrayContaining([
        'minTopUpRupees',
        'minChargeRupees',
        'quickTopUpRupees',
        'quickChargeRupees',
      ]),
    );
    expect(Object.keys(parsed)).not.toEqual(
      expect.arrayContaining(['minTopUp', 'quickTopUpAmounts', 'quickChargeAmounts']),
    );
  });
});

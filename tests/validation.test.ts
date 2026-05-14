import { describe, it, expect } from 'vitest';
import { isValidFusionLinkUrl } from '../src/utils/url-validator';
import { isBot, isInternalReferer } from '../src/utils/validation-helpers';

describe('Validation Helpers', () => {
  it('should validate FusionLink domains correctly', () => {
    expect(isValidFusionLinkUrl('https://FusionLink.com/gigs')).toBe(true);
    expect(isValidFusionLinkUrl('https://pro.FusionLink.com')).toBe(true);
    expect(isValidFusionLinkUrl('https://FusionLinkvids.com/123')).toBe(true);
    expect(isValidFusionLinkUrl('https://google.com')).toBe(false);
  });

  it('should detect bots', () => {
    expect(isBot('Googlebot')).toBe(true);
    expect(isBot('Mozilla/5.0')).toBe(false);
  });

  it('should detect internal referers', () => {
    expect(isInternalReferer('https://FusionLink.com/search')).toBe(true);
    expect(isInternalReferer('https://linkedin.com')).toBe(false);
  });
});

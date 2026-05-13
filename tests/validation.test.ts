import { describe, it, expect } from 'vitest';
import { isValidFiverrUrl } from '../src/utils/url-validator';
import { isBot, isInternalReferer } from '../src/utils/validation-helpers';

describe('Validation Helpers', () => {
  it('should validate Fiverr domains correctly', () => {
    expect(isValidFiverrUrl('https://fiverr.com/gigs')).toBe(true);
    expect(isValidFiverrUrl('https://pro.fiverr.com')).toBe(true);
    expect(isValidFiverrUrl('https://fiverrvids.com/123')).toBe(true);
    expect(isValidFiverrUrl('https://google.com')).toBe(false);
  });

  it('should detect bots', () => {
    expect(isBot('Googlebot')).toBe(true);
    expect(isBot('Mozilla/5.0')).toBe(false);
  });

  it('should detect internal referers', () => {
    expect(isInternalReferer('https://fiverr.com/search')).toBe(true);
    expect(isInternalReferer('https://linkedin.com')).toBe(false);
  });
});

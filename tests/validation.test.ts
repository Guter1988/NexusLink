import { describe, it, expect } from 'vitest';
import { isValidNexusLinkUrl } from '../src/utils/url-validator';
import { isBot, isInternalReferer } from '../src/utils/validation-helpers';

describe('Validation Helpers', () => {
  it('should validate NexusLink domains correctly', () => {
    expect(isValidNexusLinkUrl('https://NexusLink.com/gigs')).toBe(true);
    expect(isValidNexusLinkUrl('https://pro.NexusLink.com')).toBe(true);
    expect(isValidNexusLinkUrl('https://NexusLinkvids.com/123')).toBe(true);
    expect(isValidNexusLinkUrl('https://google.com')).toBe(false);
  });

  it('should detect bots', () => {
    expect(isBot('Googlebot')).toBe(true);
    expect(isBot('Mozilla/5.0')).toBe(false);
  });

  it('should detect internal referers', () => {
    expect(isInternalReferer('https://NexusLink.com/search')).toBe(true);
    expect(isInternalReferer('https://linkedin.com')).toBe(false);
  });
});

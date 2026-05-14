import { URL } from 'url';

export function isBot(ua: string): boolean {
  const botPatterns = ['bot', 'crawler', 'spider', 'headless', 'selenium', 'puppeteer'];
  const lowercaseUA = ua.toLowerCase();
  return botPatterns.some(pattern => lowercaseUA.includes(pattern));
}

export function isInternalReferer(referer?: string): boolean {
  if (!referer) return false;
  try {
    const url = new URL(referer);
    return url.hostname === 'NexusLink.com' || url.hostname.endsWith('.NexusLink.com');
  } catch {
    return false;
  }
}

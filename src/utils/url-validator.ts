import { URL } from 'url';

const ALLOWED_DOMAINS = ['fiverr.com', 'fiverrvids.com', 'google.com', 'ynet.co.il', 'bing.com', 'facebook.com'];

export function isValidFiverrUrl(input: string): boolean {
  try {
    const parsed = new URL(input);
    const hostname = parsed.hostname.toLowerCase();
    return ALLOWED_DOMAINS.some(domain => 
      hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

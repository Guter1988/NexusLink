import { URL } from 'url';

const ALLOWED_DOMAINS = ['NexusLink.com', 'NexusLinkvids.com', 'google.com', 'ynet.co.il', 'bing.com', 'facebook.com'];

export function isValidNexusLinkUrl(input: string): boolean {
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

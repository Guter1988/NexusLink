export type ClickStatus = 
  | 'VALID' 
  | 'DUPLICATE' 
  | 'BOT' 
  | 'SELF_CLICK' 
  | 'INTERNAL_ORIGIN'
  | 'RATE_LIMITED'
  | 'DAILY_CAP_REACHED'
  | 'INVALID_DESTINATION'
  | 'ALREADY_REWARDED'
  | 'REWARDED';

export interface Link {
  id: string;
  sellerId: string;
  slug: string;
  originalUrl: string;
  creatorFingerprintHash: string;
  createdAt: Date;
}

export interface ClickEvent {
  id: string;
  linkId: string;
  visitorId?: string;
  ipHash: string;
  uaHash: string;
  referer?: string;
  status: ClickStatus;
  isValid: boolean;
  createdAt: Date;
}

export interface CreditLedgerEntry {
  id: string;
  sellerId: string;
  amount: number;
  clickId: string;
  rewardKey: string; // linkId:visitorHash:date
  timestamp: Date;
}

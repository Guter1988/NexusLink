import { hash } from '../utils/hash';
import { isBot, isInternalReferer } from '../utils/validation-helpers';
import { ClickStatus, Link } from '../types/entities';
import { CreditService } from './CreditService';
import { RedisMock } from '../plugins/redis.mock';
import { config } from '../config';

export class ClickService {
  constructor(
    private clickRepo: any,
    private creditService: CreditService,
    private redis: RedisMock
  ) {}

  async handleIncomingClick(link: Link, meta: any): Promise<void> {
    const ipHash = hash(meta.ip);
    const uaHash = hash(meta.ua);
    const fingerprint = hash(meta.ip + meta.ua);

    let status: ClickStatus = 'VALID';
    let isValid = true;

    const rateKey = `rl:${ipHash}`;
    if ((await this.redis.incr(rateKey, 60)) > config.RATE_LIMIT_PER_MIN) {
      status = 'RATE_LIMITED'; isValid = false;
    }

    if (isValid && isBot(meta.ua)) { status = 'BOT'; isValid = false; }
    if (isValid && isInternalReferer(meta.referer)) { status = 'INTERNAL_ORIGIN'; isValid = false; }
    if (isValid && (meta.visitorId === link.sellerId || fingerprint === link.creatorFingerprintHash)) {
      status = 'SELF_CLICK'; isValid = false;
    }

    if (isValid) {
      const dupKey = `dup:${link.id}:${ipHash}`;
      if ((await this.redis.incr(dupKey, 86400)) > 1) {
        status = 'DUPLICATE'; isValid = false;
      }
    }

    const click = await this.clickRepo.create({
      linkId: link.id,
      visitorId: meta.visitorId,
      ipHash, uaHash, referer: meta.referer,
      status, isValid, createdAt: new Date()
    });

    if (isValid) {
      const dateKey = new Date().toISOString().split('T')[0];
      const rewardKey = `${link.id}:${ipHash}:${dateKey}`;
      
      const rewardResult = await this.creditService.processReward(link.sellerId, click.id, rewardKey);
      if (rewardResult !== 'REWARDED') {
        await this.clickRepo.updateStatus(click.id, rewardResult);
      }
    }
  }
}

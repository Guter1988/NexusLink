import { config } from '../config';

export class CreditService {
  constructor(private db: any) {}

  async processReward(sellerId: string, clickId: string, rewardKey: string) {
    return await this.db.transaction(async (tx: any) => {
      // 1. Check if click was already rewarded
      const existingByClick = await tx.ledger.findByClickId(clickId);
      if (existingByClick) return 'ALREADY_REWARDED';

      // 2. Check if this visitor/link combo was already rewarded today
      const existingByKey = await tx.ledger.findByRewardKey(rewardKey);
      if (existingByKey) return 'DUPLICATE';

      const dailyTotal = await tx.ledger.getDailyTotal(sellerId);
      if (dailyTotal + config.REWARD_AMOUNT > config.DAILY_REWARD_CAP) {
        return 'DAILY_CAP_REACHED';
      }

      await tx.ledger.create({
        sellerId,
        amount: config.REWARD_AMOUNT,
        clickId,
        rewardKey,
        timestamp: new Date()
      });

      return 'REWARDED';
    });
  }
}

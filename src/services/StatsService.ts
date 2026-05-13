export class StatsService {
  constructor(private clickRepo: any, private ledgerRepo: any, private linkRepo: any) {}

  async getDashboardData(sellerId: string) {
    const [
      totalCredits,
      todayCredits,
      totalClicks,
      validClicks,
      recentRewards,
      dailySeries,
      statusBreakdown
    ] = await Promise.all([
      this.ledgerRepo.sumCreditsBySeller(sellerId),
      this.ledgerRepo.getDailyTotal(sellerId),
      this.clickRepo.countBySeller(sellerId),
      this.clickRepo.countValidBySeller(sellerId),
      this.ledgerRepo.getRecentRewards(sellerId, 5),
      this.ledgerRepo.getDailySeries(sellerId, 7),
      this.clickRepo.getStatusBreakdown(sellerId)
    ]);

    // Enhance recent rewards with slug info
    const enhancedRewards = await Promise.all(recentRewards.map(async (reward: any) => {
      const click = await this.clickRepo.findById(reward.clickId);
      const link = await this.linkRepo.findById(click.linkId);
      return {
        clickId: reward.clickId,
        amount: reward.amount,
        awardedAt: reward.timestamp,
        linkId: link.id,
        slug: link.slug
      };
    }));

    const invalidClicks = totalClicks - validClicks;
    const rewardedClicks = await this.ledgerRepo.countRewardedClicks(sellerId);
    const conversionRate = totalClicks > 0 ? validClicks / totalClicks : 0;

    return {
      sellerId,
      summary: {
        totalCreditsEarned: totalCredits,
        todayCreditsEarned: todayCredits,
        dailyRewardCap: 5.0,
        remainingDailyCap: Math.max(0, 5.0 - todayCredits),
        totalClicks,
        validClicks,
        invalidClicks,
        rewardedClicks,
        conversionRate: Number(conversionRate.toFixed(4))
      },
      recentRewards: enhancedRewards,
      dailySeries,
      statusBreakdown
    };
  }
}

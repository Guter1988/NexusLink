import { Link, ClickEvent, CreditLedgerEntry } from '../types/entities';

export class DbMock {
  public links: Link[] = [];
  public clicks: ClickEvent[] = [];
  public ledger: CreditLedgerEntry[] = [];

  async transaction(fn: any) {
    return fn({
      ledger: this.ledgerRepo,
      clickRepo: this.clickRepo,
      linkRepo: this.linkRepo
    });
  }

  get ledgerRepo() {
    return {
      findByClickId: async (id: string) => this.ledger.find(e => e.clickId === id),
      findByRewardKey: async (key: string) => this.ledger.find(e => e.rewardKey === key),
      getDailyTotal: async (sellerId: string) => {
        const now = new Date();
        return this.ledger
          .filter(e => e.sellerId === sellerId && e.timestamp.toDateString() === now.toDateString())
          .reduce((sum, e) => sum + e.amount, 0);
      },
      create: async (entry: CreditLedgerEntry) => {
        this.ledger.push(entry);
        return entry;
      },
      sumCreditsBySeller: async (sellerId: string) => {
        return this.ledger
          .filter(e => e.sellerId === sellerId)
          .reduce((sum, e) => sum + e.amount, 0);
      },
      getRecentRewards: async (sellerId: string, limit: number) => {
        return [...this.ledger]
          .filter(e => e.sellerId === sellerId)
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
          .slice(0, limit);
      },
      getDailySeries: async (sellerId: string, days: number) => {
        const series = [];
        for (let i = 0; i < days; i++) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const dateStr = date.toISOString().split('T')[0];
          const credits = this.ledger
            .filter(e => e.sellerId === sellerId && e.timestamp.toISOString().split('T')[0] === dateStr)
            .reduce((sum, e) => sum + e.amount, 0);
          series.unshift({ date: dateStr, credits });
        }
        return series;
      },
      countRewardedClicks: async (sellerId: string) => {
        return this.ledger.filter(e => e.sellerId === sellerId).length;
      }
    };
  }

  get linkRepo() {
    return {
      create: async (link: Link) => { this.links.push(link); return link; },
      findBySlug: async (slug: string) => this.links.find(l => l.slug === slug),
      findById: async (id: string) => this.links.find(l => l.id === id),
    };
  }

  get clickRepo() {
    return {
      create: async (click: ClickEvent) => { 
        const id = Math.random().toString(36).substring(7);
        const newClick = { ...click, id };
        this.clicks.push(newClick); 
        return newClick; 
      },
      findById: async (id: string) => this.clicks.find(c => c.id === id),
      updateStatus: async (id: string, status: any) => {
        const click = this.clicks.find(c => c.id === id);
        if (click) {
          click.status = status;
          click.isValid = (status === 'VALID');
        }
      },
      countBySeller: async (sellerId: string) => {
        const linkIds = this.links.filter(l => l.sellerId === sellerId).map(l => l.id);
        return this.clicks.filter(c => linkIds.includes(c.linkId)).length;
      },
      countValidBySeller: async (sellerId: string) => {
        const linkIds = this.links.filter(l => l.sellerId === sellerId).map(l => l.id);
        return this.clicks.filter(c => linkIds.includes(c.linkId) && c.isValid).length;
      },
      getStatusBreakdown: async (sellerId: string) => {
        const linkIds = this.links.filter(l => l.sellerId === sellerId).map(l => l.id);
        const relevantClicks = this.clicks.filter(c => linkIds.includes(c.linkId));
        const breakdown: Record<string, number> = {
          VALID: 0, DUPLICATE: 0, BOT: 0, SELF_CLICK: 0,
          INTERNAL_ORIGIN: 0, RATE_LIMITED: 0, DAILY_CAP_REACHED: 0, INVALID_DESTINATION: 0
        };
        relevantClicks.forEach(c => {
          if (breakdown[c.status] !== undefined) breakdown[c.status]++;
        });
        return breakdown;
      }
    };
  }
}


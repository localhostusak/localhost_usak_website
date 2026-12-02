// Veritabanı enum değerleri (founder / core / contributor) Payload CMS ile birebir aynıdır;
// ekrandaki kurumsal başlık eşlemeleri TEAM_TIER_META üzerinden yönetilir.
export type TeamCategory = 'founder' | 'core' | 'contributor';

export interface TeamMemberItem {
  id: string | number;
  name: string;
  category: TeamCategory;
  title?: string;
  occupation?: string;
  avatarUrl?: string;
  avatarFocalX?: number;
  avatarFocalY?: number;
  bio?: string;
  linkedin?: string;
  github?: string;
  instagram?: string;
  x?: string;
  website?: string;
  sortOrder: number;
  isActive: boolean;
}

export const TEAM_TIER_META: Record<
  TeamCategory,
  {
    badgeLabel: string;
    sectionTitle: string;
    sectionSubtitle: string;
  }
> = {
  founder: {
    badgeLabel: 'Co-Founder',
    sectionTitle: 'Co-Founders',
    sectionSubtitle: 'Topluluğun vizyonunu kuran, kültürünü ve stratejik yönünü şekillendiren kurucu ortaklar.',
  },
  core: {
    badgeLabel: 'Topluluk Yöneticisi',
    sectionTitle: 'Topluluk Yöneticileri',
    sectionSubtitle: 'Buluşmaları, tasarım sistemini, kariyer desteğini ve açık kaynak projeleri koordine eden çekirdek yönetim ekibi.',
  },
  contributor: {
    badgeLabel: 'Topluluk Elçisi',
    sectionTitle: 'Topluluk Elçileri',
    sectionSubtitle: 'Bilgi birikimiyle, enerjisiyle ve gönüllü emeğiyle Uşak teknoloji ekosistemini ileri taşıyan elçilerimiz.',
  },
};

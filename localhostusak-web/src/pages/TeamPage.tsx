import React, { useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AlertTriangle, ChevronDown, Crown, Mail, Shield, Sparkles, Users } from 'lucide-react';
import { PageHero } from '../components/layout/PageHero';
import { WhatsAppIcon } from '../components/shared';
import { TEAM_TIER_META, TeamCategory, TeamMemberItem } from '../types/team';
import { fetchTeamMembers, getCachedTeamMembers } from '../services/api';
import { useCmsCollection } from '../hooks/useCmsCollection';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLinks } from '../context/LinksContext';
import { useWhatsAppModal } from '../context/WhatsAppModalContext';
import { TeamMemberCard } from '../components/team/TeamMemberCard';
import { TeamMemberModal } from '../components/team/TeamMemberModal';
import { TeamBranchConnector } from '../components/team/TeamBranchConnector';
import seoPages from '../seo/pages.json';

type TeamFilter = 'all' | TeamCategory;

const TIER_ICONS: Record<TeamCategory, React.ReactNode> = {
  founder: <Crown size={15} />,
  core: <Shield size={15} />,
  contributor: <Sparkles size={15} />,
};

export const TeamPage: React.FC = () => {
  const { items: members, isLoading, error, retry } = useCmsCollection<TeamMemberItem>(
    fetchTeamMembers,
    getCachedTeamMembers()
  );
  const { links } = useLinks();
  const { openWhatsAppWithRules } = useWhatsAppModal();

  const [filter, setFilter] = useState<TeamFilter>('all');
  const [selectedMember, setSelectedMember] = useState<TeamMemberItem | null>(null);
  // Hiyerarşi ilk açılışta tam görünsün diye tüm kademeler açık başlar.
  const [collapsedTiers, setCollapsedTiers] = useState<Record<TeamCategory, boolean>>({
    founder: false,
    core: false,
    contributor: false,
  });

  usePageMeta({
    title: seoPages['/biz-kimiz'].title,
    description: seoPages['/biz-kimiz'].description,
  });

  const sortedMembers = useMemo(
    () => [...members].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [members]
  );

  const founders = useMemo(
    () => sortedMembers.filter((m) => m.category === 'founder'),
    [sortedMembers]
  );
  const coreManagers = useMemo(
    () => sortedMembers.filter((m) => m.category === 'core'),
    [sortedMembers]
  );
  const ambassadors = useMemo(
    () => sortedMembers.filter((m) => m.category === 'contributor'),
    [sortedMembers]
  );

  // Modal içindeki Önceki/Sonraki gezintisi aktif filtre sekmesindeki sırayı takip eder.
  const orderedVisibleMembers = useMemo(() => {
    if (filter === 'founder') return founders;
    if (filter === 'core') return coreManagers;
    if (filter === 'contributor') return ambassadors;
    return [...founders, ...coreManagers, ...ambassadors];
  }, [filter, founders, coreManagers, ambassadors]);

  const toggleTierCollapse = (category: TeamCategory) => {
    setCollapsedTiers((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleNavigateModal = (direction: 'prev' | 'next') => {
    if (!selectedMember || orderedVisibleMembers.length <= 1) return;
    const currentIndex = orderedVisibleMembers.findIndex((m) => m.id === selectedMember.id);
    if (currentIndex === -1) return;
    const nextIndex =
      direction === 'next'
        ? (currentIndex + 1) % orderedVisibleMembers.length
        : (currentIndex - 1 + orderedVisibleMembers.length) % orderedVisibleMembers.length;
    setSelectedMember(orderedVisibleMembers[nextIndex]);
  };

  const filterTabs: { key: TeamFilter; label: string; count: number; icon: React.ReactNode }[] = [
    { key: 'all', label: 'Tüm Hiyerarşi', count: sortedMembers.length, icon: <Users size={14} /> },
    { key: 'founder', label: 'Co-Founders', count: founders.length, icon: <Crown size={14} /> },
    { key: 'core', label: 'Topluluk Yöneticileri', count: coreManagers.length, icon: <Shield size={14} /> },
    { key: 'contributor', label: 'Topluluk Elçileri', count: ambassadors.length, icon: <Sparkles size={14} /> },
  ];

  const renderBranchSection = (
    category: TeamCategory,
    list: TeamMemberItem[],
    gridVariant: 'founders' | 'core' | 'ambassadors'
  ) => {
    if (list.length === 0) return null;
    const meta = TEAM_TIER_META[category];
    const isCollapsed = collapsedTiers[category];

    return (
      <section className={`team-tier-section tier-${category}`} aria-labelledby={`tier-heading-${category}`}>
        <div className="team-tier-header">
          <button
            type="button"
            className={`team-tier-toggle tier-${category}`}
            onClick={() => toggleTierCollapse(category)}
            aria-expanded={!isCollapsed}
            aria-controls={`tier-grid-${category}`}
          >
            <span className="team-tier-toggle-icon">{TIER_ICONS[category]}</span>
            <span id={`tier-heading-${category}`} className="team-tier-toggle-title">
              {meta.sectionTitle}
            </span>
            <span className="team-tier-count">{list.length}</span>
            <ChevronDown
              size={15}
              className={`team-tier-chevron ${isCollapsed ? 'is-collapsed' : ''}`}
            />
          </button>

          <p className="team-tier-subtitle">{meta.sectionSubtitle}</p>
        </div>

        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div
              id={`tier-grid-${category}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              style={{ overflow: 'hidden' }}
            >
              {/* İç boşluk olmadan overflow:hidden kart gölgelerini kenarlardan kesiyor */}
              <div className="team-tier-collapse-inner">
                <div className={`team-grid team-grid-${gridVariant}`}>
                  {list.map((member, index) => (
                    <TeamMemberCard
                      key={member.id}
                      member={member}
                      index={index}
                      featured={category === 'founder'}
                      onSelect={setSelectedMember}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="team-page-root">
        <PageHero
          tag="// BİZ KİMİZ & TOPLULUK YAPIMIZ"
          title="Localhost Uşak'ı Büyüten"
          highlightText="İnsanlar"
          description="Sıfır hiyerarşi ilkesiyle Uşak'ta yazılım, tasarım ve teknoloji kültürünü birlikte inşa eden kurucularımız, topluluk yöneticilerimiz ve topluluk elçilerimiz."
        />

        <div className="container team-page-container">
          <div className="team-filter-bar" role="tablist" aria-label="Ekip kademe filtresi">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`team-filter-pill ${active ? 'is-active' : ''}`}
                >
                  <span className="team-filter-icon">{tab.icon}</span>
                  <span>{tab.label}</span>
                  <span className="team-filter-count">{tab.count}</span>
                </button>
              );
            })}
          </div>

          {isLoading ? (
            <div className="team-loading-stack" role="status" aria-busy="true" aria-label="Ekip üyeleri yükleniyor">
              <div className="team-grid team-grid-founders">
                <div className="team-skeleton-card is-featured" />
                <div className="team-skeleton-card is-featured" />
              </div>
              <div className="team-grid team-grid-core">
                <div className="team-skeleton-card" />
                <div className="team-skeleton-card" />
                <div className="team-skeleton-card" />
              </div>
            </div>
          ) : error ? (
            <div className="team-error-box">
              <AlertTriangle size={40} style={{ color: 'var(--accent-primary)', margin: '0 auto 1rem' }} />
              <h3>Ekip Bilgileri Alınamadı</h3>
              <p>Lütfen bağlantınızı kontrol edip tekrar deneyin.</p>
              <button type="button" onClick={retry} className="btn btn-secondary btn-sm">
                Tekrar Dene
              </button>
            </div>
          ) : (
            <div className="team-tree-wrapper">
              {(filter === 'all' || filter === 'founder') &&
                renderBranchSection('founder', founders, 'founders')}

              {filter === 'all' && founders.length > 0 && coreManagers.length > 0 && (
                <TeamBranchConnector
                  variant="gold-to-terracotta"
                  label="Strateji & Topluluk Koordinasyonu"
                />
              )}

              {(filter === 'all' || filter === 'core') &&
                renderBranchSection('core', coreManagers, 'core')}

              {filter === 'all' && coreManagers.length > 0 && ambassadors.length > 0 && (
                <TeamBranchConnector
                  variant="terracotta-to-cobalt"
                  label="Ekosistem & Gönüllü Yayılımı"
                />
              )}

              {(filter === 'all' || filter === 'contributor') &&
                renderBranchSection('contributor', ambassadors, 'ambassadors')}
            </div>
          )}

          {/* Topluluk elçisi katılım çağrısı */}
          <section className="team-cta-card">
            <div className="team-cta-inner">
              <span className="team-cta-badge">TOPLULUK ELÇİSİ OL</span>
              <h2>Bilgini Paylaş, Uşak Teknoloji Ekosistemine Güç Kat</h2>
              <p>
                Etkinlik koordinasyonunda yer almak, teknik oturumlarda deneyim paylaşmak veya açık kaynak
                projelerimize katkı sunmak istersen masamızda sana da her zaman yer var.
              </p>

              <div className="team-cta-actions">
                {links.whatsappGeneral && (
                  <button
                    type="button"
                    className="btn btn-whatsapp"
                    onClick={() => openWhatsAppWithRules(links.whatsappGeneral, 'Topluluk Elçisi Başvurusu')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}
                  >
                    <WhatsAppIcon size={18} />
                    <span>Topluluğa Katıl</span>
                  </button>
                )}
                <a
                  href="mailto:localhostusak@gmail.com?subject=Topluluk%20El%C3%A7isi%20Olmak%20%C4%B0stiyorum"
                  className="btn btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Mail size={18} />
                  <span>İletişime Geç</span>
                </a>
              </div>
            </div>
          </section>
        </div>

        <TeamMemberModal
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          onNavigate={handleNavigateModal}
          hasNavigation={orderedVisibleMembers.length > 1}
        />
      </div>
    </MotionConfig>
  );
};

export default TeamPage;

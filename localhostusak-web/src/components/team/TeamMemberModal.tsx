import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Briefcase, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { TEAM_TIER_META, TeamMemberItem } from '../../types/team';
import { TeamMemberAvatar } from './TeamMemberAvatar';
import { getMemberSocialLinks } from './SocialBrandIcons';

interface TeamMemberModalProps {
  member: TeamMemberItem | null;
  onClose: () => void;
  onNavigate?: (direction: 'prev' | 'next') => void;
  hasNavigation?: boolean;
}

export const TeamMemberModal: React.FC<TeamMemberModalProps> = ({
  member,
  onClose,
  onNavigate,
  hasNavigation = false,
}) => {
  // Modal açıkken arka sayfa kaymasını kilitleyip ESC ve yön tuşlarını dinliyoruz.
  useEffect(() => {
    if (!member) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (hasNavigation && onNavigate && e.key === 'ArrowLeft') {
        onNavigate('prev');
      } else if (hasNavigation && onNavigate && e.key === 'ArrowRight') {
        onNavigate('next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [member, onClose, onNavigate, hasNavigation]);

  const socialItems = member ? getMemberSocialLinks(member, 17, 'X / Twitter') : [];

  return (
    <AnimatePresence>
      {member && (
        <motion.div
          className="team-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-modal-member-name"
        >
          <motion.div
            key={member.id}
            className={`team-modal-card tier-${member.category}`}
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`team-modal-ambient tier-${member.category}`} aria-hidden="true" />

            <button
              type="button"
              className="team-modal-close"
              onClick={onClose}
              aria-label="Profil penceresini kapat"
              title="Kapat (ESC)"
            >
              <X size={18} />
            </button>

            <div className="team-modal-header">
              <div className="team-modal-avatar-wrap">
                <TeamMemberAvatar
                  name={member.name}
                  avatarUrl={member.avatarUrl}
                  focalX={member.avatarFocalX}
                  focalY={member.avatarFocalY}
                  category={member.category}
                  size="lg"
                  priority
                />
              </div>

              <div className="team-modal-identity">
                <span className={`team-tier-pill tier-${member.category}`}>
                  {TEAM_TIER_META[member.category].badgeLabel}
                </span>

                <h2 id="team-modal-member-name" className="team-modal-name">
                  {member.name}
                </h2>

                {(member.title || member.occupation) && (
                  <div className="team-modal-role-row">
                    {member.title && <span className="team-modal-role">{member.title}</span>}
                    {member.occupation && (
                      <span className="team-modal-occupation">
                        <Briefcase size={13} className="team-modal-role-icon" aria-hidden="true" />
                        <span>{member.occupation}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="team-modal-body">
              <div className="team-modal-section-label">Hakkında & Topluluk Katkısı</div>
              <div className="team-modal-bio-box">
                {/* Panelden bio henüz girilmemiş profiller için varsayılan açıklama */}
                <p>
                  {member.bio ||
                    'Localhost Uşak teknoloji ve yazılım topluluğunun üretken masalarında bilgi paylaşımı ve ortak projelerle ekosistemin büyümesine katkı sunuyor.'}
                </p>
              </div>

              {socialItems.length > 0 && (
                <div className="team-modal-socials-block">
                  <div className="team-modal-section-label">Bağlantılar</div>
                  <div className="team-modal-social-list">
                    {socialItems.map((social) => (
                      <motion.a
                        key={social.key}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`team-modal-social-pill social-${social.key}`}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <span className="team-modal-social-icon">{social.icon}</span>
                        <span>{social.label}</span>
                        <ExternalLink size={13} className="team-modal-social-ext" />
                      </motion.a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="team-modal-footer">
              {hasNavigation && onNavigate ? (
                <div className="team-modal-nav">
                  <button
                    type="button"
                    className="team-modal-nav-btn"
                    onClick={() => onNavigate('prev')}
                    aria-label="Önceki ekip üyesi"
                  >
                    <ChevronLeft size={16} />
                    <span>Önceki</span>
                  </button>
                  <button
                    type="button"
                    className="team-modal-nav-btn"
                    onClick={() => onNavigate('next')}
                    aria-label="Sonraki ekip üyesi"
                  >
                    <span>Sonraki</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              ) : (
                <span />
              )}

              <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>
                Kapat
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Briefcase } from 'lucide-react';
import { TEAM_TIER_META, TeamMemberItem } from '../../types/team';
import { TeamMemberAvatar } from './TeamMemberAvatar';
import { getMemberSocialLinks } from './SocialBrandIcons';

interface TeamMemberCardProps {
  member: TeamMemberItem;
  index: number;
  featured?: boolean;
  onSelect: (member: TeamMemberItem) => void;
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = ({
  member,
  index,
  featured = false,
  onSelect,
}) => {
  const cardRef = useRef<HTMLElement>(null);
  const tierMeta = TEAM_TIER_META[member.category];
  const socialLinks = getMemberSocialLinks(member, 15);

  // Kart üzerindeki hafif ışık takibi için imleç koordinatlarını CSS değişkenine yazıyoruz.
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(member);
    }
  };

  return (
    <motion.article
      ref={cardRef}
      className={`team-member-card tier-${member.category} ${featured ? 'is-featured' : ''}`}
      onMouseMove={handleMouseMove}
      onClick={() => onSelect(member)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${member.name} profilini görüntüle`}
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index, 8) * 0.05,
        ease: [0.16, 1, 0.3, 1],
      }}
      // Hover'da kartı yukarı zıplatmıyoruz; sadece tıklamada hafif basılma hissi veriyoruz.
      whileTap={{ scale: 0.995 }}
    >
      <span className="team-card-spotlight" aria-hidden="true" />

      <div className="team-card-top">
        <TeamMemberAvatar
          name={member.name}
          avatarUrl={member.avatarUrl}
          focalX={member.avatarFocalX}
          focalY={member.avatarFocalY}
          category={member.category}
          size={featured ? 'md' : 'sm'}
          priority={featured}
        />

        <span className={`team-tier-pill tier-${member.category}`}>
          {tierMeta.badgeLabel}
        </span>
      </div>

      <div className="team-card-body">
        <h3 className="team-card-name">{member.name}</h3>

        {(member.title || member.occupation) && (
          <div className="team-card-role-line">
            {member.title && <span className="team-card-role">{member.title}</span>}
            {member.occupation && (
              <span className="team-card-occupation">
                <Briefcase size={12} aria-hidden="true" />
                <span>{member.occupation}</span>
              </span>
            )}
          </div>
        )}

        {member.bio && <p className="team-card-bio">{member.bio}</p>}
      </div>

      <div className="team-card-footer">
        {/* Sosyal linklere tıklanınca detay modalı açılmasın */}
        <div
          className="team-card-socials"
          onClick={(e) => e.stopPropagation()}
        >
          {socialLinks.map((social) => (
            <motion.a
              key={social.key}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`team-social-icon-btn social-${social.key}`}
              aria-label={`${member.name} — ${social.label}`}
              title={social.label}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
            >
              {social.icon}
            </motion.a>
          ))}
        </div>

        <span className="team-card-cta">
          <span>Profili İncele</span>
          <ArrowUpRight size={14} />
        </span>
      </div>
    </motion.article>
  );
};

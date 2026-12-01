import React, { useEffect, useState } from 'react';
import { TeamCategory } from '../../types/team';

interface TeamMemberAvatarProps {
  name: string;
  avatarUrl?: string;
  category: TeamCategory;
  size?: 'sm' | 'md' | 'lg';
  priority?: boolean;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'LU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export const TeamMemberAvatar: React.FC<TeamMemberAvatarProps> = ({
  name,
  avatarUrl,
  category,
  size = 'md',
  priority = false,
}) => {
  const [hasError, setHasError] = useState(false);

  // Modal içinde Önceki/Sonraki geçişlerinde önceki kişinin görsel hata durumu sıradaki kişiye taşınmasın.
  useEffect(() => {
    setHasError(false);
  }, [avatarUrl]);

  const showImage = Boolean(avatarUrl) && !hasError;

  return (
    <div className={`team-avatar-frame tier-${category} size-${size}`}>
      <span className="team-avatar-trace" aria-hidden="true" />
      <div className="team-avatar-mat">
        <div className="team-avatar-media">
          {showImage ? (
            <img
              src={avatarUrl}
              alt={name}
              className="team-avatar-img"
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              onError={() => setHasError(true)}
            />
          ) : (
            // Fotoğraf yoksa veya yüklenemezse kırık ikon yerine baş harf monogramı basıyoruz.
            <span className="team-avatar-initials" aria-label={name}>
              {getInitials(name)}
            </span>
          )}
          <span className="team-avatar-glass-sheen" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

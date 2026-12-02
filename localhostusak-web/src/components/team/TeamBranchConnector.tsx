import React from 'react';
import { motion } from 'motion/react';

interface TeamBranchConnectorProps {
  label?: string;
  variant?: 'gold-to-terracotta' | 'terracotta-to-cobalt';
}

// Masaüstünde kademeler arası dallanmayı, mobilde sade dikey akış çizgisini verir.
export const TeamBranchConnector: React.FC<TeamBranchConnectorProps> = ({
  label,
  variant = 'gold-to-terracotta',
}) => {
  return (
    <motion.div
      className={`team-branch-connector ${variant}`}
      initial={{ opacity: 0, scaleY: 0.85 }}
      whileInView={{ opacity: 1, scaleY: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      aria-hidden="true"
    >
      <div className="team-branch-spine-top">
        <span className="team-branch-pulse" />
      </div>

      <div className="team-branch-junction">
        <span className="team-branch-node" />
        {label && <span className="team-branch-label">{label}</span>}
      </div>

      <div className="team-branch-fork">
        <span className="team-branch-arm-center" />
      </div>
    </motion.div>
  );
};

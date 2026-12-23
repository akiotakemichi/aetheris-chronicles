import React from 'react';
import { Crown, Droplet, Flame, Shield, Skull, Sparkles, Sword, Zap } from 'lucide-react';

interface ItemIconProps {
  iconKey: string;
  className?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ iconKey, className = 'w-5 h-5' }) => {
  switch (iconKey) {
    case 'droplet':
      return <Droplet className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'sword':
      return <Sword className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'zap':
      return <Zap className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};

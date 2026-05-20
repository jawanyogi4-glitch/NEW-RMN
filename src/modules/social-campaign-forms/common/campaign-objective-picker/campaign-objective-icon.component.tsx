import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, Clock, Heart, RefreshCcw, Smartphone, UserPlus, Video } from 'lucide-react';
import type { CampaignObjectiveLogoKey } from '../../helpers/campaign-objectives.config';

const ICON_MAP: Record<CampaignObjectiveLogoKey, LucideIcon> = {
  awareness: Clock,
  traffic: ArrowRight,
  conversion: RefreshCcw,
  engagement: Heart,
  app_installs: Smartphone,
  video_views: Video,
  lead_generation: UserPlus,
};

type CampaignObjectiveIconProps = {
  logoKey: CampaignObjectiveLogoKey;
  className?: string;
  size?: number;
  strokeWidth?: number;
};

const CampaignObjectiveIcon: FC<CampaignObjectiveIconProps> = ({
  logoKey,
  className,
  size = 56,
  strokeWidth = 1.25,
}) => {
  const Icon = ICON_MAP[logoKey];
  return <Icon className={className} size={size} strokeWidth={strokeWidth} aria-hidden />;
};

export default CampaignObjectiveIcon;

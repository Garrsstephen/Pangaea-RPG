import { memo } from 'react';
import type { ClassAscensionId, DruidFormId } from '../types/game';
import { getAscensionSpriteKey } from '../data/ascensionData';
import { PixelSprite } from './PixelSprite';

interface AscensionSpriteSvgProps {
  ascensionId: ClassAscensionId;
  size?: number;
  className?: string;
  druidForm?: DruidFormId | null;
  hpRatio?: number;
  spiritBladesCount?: number;
  reaveChargePct?: number;
  animate?: boolean;
  awakeningRank?: number;
}

export const AscensionSpriteSvg = memo(function AscensionSpriteSvg({
  ascensionId,
  size = 86,
  className = '',
  druidForm,
  hpRatio = 1,
  spiritBladesCount = 3,
  reaveChargePct = 50,
  animate: _animate = false,
  awakeningRank: _awakeningRank = 0,
}: AscensionSpriteSvgProps) {
  return (
    <PixelSprite
      sprite={getAscensionSpriteKey(ascensionId, druidForm)}
      size={size}
      className={className}
      ascensionId={ascensionId}
      druidForm={druidForm}
      hpRatio={hpRatio}
      spiritBladesCount={spiritBladesCount}
      reaveChargePct={reaveChargePct}
      animateAscension={false}
      awakeningRank={0}
      showAura={false}
    />
  );
});

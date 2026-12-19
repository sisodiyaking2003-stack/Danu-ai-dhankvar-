import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { AvatarSettings, AvatarState } from '../types/dhanno';

const PORTRAIT_SRC = '/src/assets/images/dhanno_avatar_portrait_1797695508415.jpg';
const THINKING_SRC = '/src/assets/images/dhanno_avatar_thinking_1797695509491.jpg';

const STATE_LABEL: Record<AvatarState, string> = {
  idle: 'तैयार',
  listening: 'सुन रही हूँ...',
  thinking: 'सोच रही हूँ...',
  speaking: 'बोल रही हूँ...',
  stopped: 'रुका हुआ (Emergency Stop)',
};

const SIZE_CLASS: Record<AvatarSettings['size'], string> = {
  compact: 'w-28 h-28',
  medium: 'w-44 h-44',
  large: 'w-60 h-60 md:w-72 md:h-72',
};

interface DhannoAvatarProps {
  state: AvatarState;
  settings: AvatarSettings;
  showCaption?: boolean;
  className?: string;
}

export const DhannoAvatar: React.FC<DhannoAvatarProps> = ({
  state,
  settings,
  showCaption = true,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  if (!settings.enabled) {
    return null;
  }

  const isAnimated = settings.mode === 'animated' && state !== 'stopped';
  const useThinkingArt = state === 'thinking' || state === 'listening';
  const activeSrc = useThinkingArt ? THINKING_SRC : PORTRAIT_SRC;

  const glowAlpha = Math.max(0.08, Math.min(0.65, settings.glowIntensity / 140));
  const speedDur =
    settings.speed === 'lively' ? '2.6s' : settings.speed === 'calm' ? '6s' : '4.2s';

  const auraColor =
    state === 'stopped'
      ? `rgba(220, 38, 38, ${glowAlpha * 0.7})`
      : state === 'listening'
      ? `rgba(59, 123, 224, ${glowAlpha})`
      : state === 'speaking'
      ? `rgba(139, 124, 255, ${Math.min(0.8, glowAlpha * 1.25)})`
      : `rgba(139, 124, 255, ${glowAlpha})`;

  const frameAnimClass = !isAnimated
    ? ''
    : state === 'speaking'
    ? 'avatar-speak'
    : 'avatar-float';

  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <div className={`relative ${SIZE_CLASS[settings.size]} flex items-center justify-center`}>
        <div
          className={`absolute inset-0 rounded-full blur-2xl transition-opacity duration-500 ${
            isAnimated && state === 'listening' ? 'avatar-aura-listen' : ''
          }`}
          style={{
            background: `radial-gradient(circle, ${auraColor} 0%, rgba(79, 141, 245, 0.08) 55%, transparent 75%)`,
          }}
          aria-hidden="true"
        />

        {isAnimated && (
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <span
              className="avatar-mote absolute top-[14%] left-[12%] h-1.5 w-1.5 rounded-full bg-violet-300/80"
              style={{ animationDuration: speedDur, animationDelay: '0s' }}
            />
            <span
              className="avatar-mote absolute top-[22%] right-[10%] h-1 w-1 rounded-full bg-sky-300/85"
              style={{ animationDuration: speedDur, animationDelay: '1.1s' }}
            />
            <span
              className="avatar-mote absolute bottom-[22%] left-[16%] h-1 w-1 rounded-full bg-indigo-200/80"
              style={{ animationDuration: speedDur, animationDelay: '2.2s' }}
            />
            <span
              className="avatar-mote absolute bottom-[18%] right-[18%] h-1.5 w-1.5 rounded-full bg-fuchsia-200/75"
              style={{ animationDuration: speedDur, animationDelay: '0.7s' }}
            />
          </div>
        )}

        <div
          className={`relative z-10 h-full w-full overflow-hidden rounded-full border border-indigo-300/30 dark:border-violet-400/25 bg-[#0b0e17] shadow-lg transition-transform duration-300 ${frameAnimClass}`}
          style={{
            boxShadow: `0 0 ${Math.round(settings.glowIntensity * 0.45)}px ${auraColor}`,
            animationDuration: state === 'speaking' ? '1.1s' : speedDur,
          }}
        >
          {!imgError ? (
            <img
              src={activeSrc}
              alt="DHANNO AI — काल्पनिक होलोग्राफिक सहायक अवतार"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-top transition-opacity duration-300"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-900 via-violet-900 to-slate-900 p-4 text-center text-indigo-100">
              <Sparkles className="mb-2 h-8 w-8 opacity-85" />
              <span className="font-display text-sm font-semibold">DHANNO AI</span>
            </div>
          )}

          {isAnimated && state === 'speaking' && (
            <div
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-violet-300/70"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      {showCaption && (
        <div className="mt-3 text-center">
          <div className="text-sm font-medium text-[#141724] dark:text-[#eef0f8]">
            {STATE_LABEL[state]}
          </div>
          <div className="mt-0.5 text-xs text-[#58607a] dark:text-[#9aa3bd]">
            काल्पनिक AI अवतार · वास्तविक व्यक्ति नहीं
          </div>
        </div>
      )}
    </div>
  );
};

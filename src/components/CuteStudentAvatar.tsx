interface CuteStudentAvatarProps {
  seed: number | string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const AVATAR_THEMES = [
  { bg: 'bg-sky-100', ring: 'border-sky-200', shirt: '#38BDF8', hair: '#3B2F2F', cheek: '#FDA4AF' },
  { bg: 'bg-pink-100', ring: 'border-pink-200', shirt: '#FB7185', hair: '#4A3228', cheek: '#FCA5A5' },
  { bg: 'bg-emerald-100', ring: 'border-emerald-200', shirt: '#34D399', hair: '#2D2A32', cheek: '#FDA4AF' },
  { bg: 'bg-amber-100', ring: 'border-amber-200', shirt: '#FBBF24', hair: '#422006', cheek: '#FB7185' },
  { bg: 'bg-violet-100', ring: 'border-violet-200', shirt: '#A78BFA', hair: '#312E81', cheek: '#FDA4AF' },
  { bg: 'bg-orange-100', ring: 'border-orange-200', shirt: '#FB923C', hair: '#3F2E26', cheek: '#FDA4AF' },
];

export default function CuteStudentAvatar({ seed, name, size = 'md' }: CuteStudentAvatarProps) {
  const num = typeof seed === 'number'
    ? seed
    : seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const theme = AVATAR_THEMES[Math.abs(num) % AVATAR_THEMES.length];
  const hasBow = name.startsWith('เด็กหญิง') || name.startsWith('ด.ญ.') || Math.abs(num) % 2 === 1;

  const sizeClass =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  return (
    <div
      className={`${sizeClass} rounded-[14px] ${theme.bg} border ${theme.ring} flex items-center justify-center shrink-0 overflow-hidden shadow-2xs`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {/* Shirt / shoulders */}
        <path d="M14 64 C14 48, 50 48, 50 64 Z" fill={theme.shirt} />
        <path d="M24 50 L32 56 L40 50" fill="#FFFFFF" opacity="0.9" />
        {/* Hair back */}
        <circle cx="32" cy="29" r="16" fill={theme.hair} />
        {hasBow && (
          <>
            <circle cx="17" cy="29" r="6" fill={theme.hair} />
            <circle cx="47" cy="29" r="6" fill={theme.hair} />
          </>
        )}
        {/* Face */}
        <circle cx="32" cy="31" r="13.5" fill="#FFE6D5" />
        {/* Bangs */}
        <path d="M18 28 C21 16, 43 16, 46 28 C41 23, 35 24, 32 21 C29 24, 23 23, 18 28 Z" fill={theme.hair} />
        {/* Cute hair ribbon for girl */}
        {hasBow && (
          <g transform="translate(42, 16) rotate(15)">
            <ellipse cx="-3" cy="0" rx="3.5" ry="2.2" fill="#FB7185" />
            <ellipse cx="3" cy="0" rx="3.5" ry="2.2" fill="#FB7185" />
            <circle cx="0" cy="0" r="1.6" fill="#FFE4E6" />
          </g>
        )}
        {/* Eyes */}
        <circle cx="26.5" cy="31.5" r="2" fill="#1E293B" />
        <circle cx="37.5" cy="31.5" r="2" fill="#1E293B" />
        <circle cx="27.2" cy="30.8" r="0.7" fill="#FFFFFF" />
        <circle cx="38.2" cy="30.8" r="0.7" fill="#FFFFFF" />
        {/* Rosy cheeks */}
        <ellipse cx="22.5" cy="35" rx="2.5" ry="1.4" fill={theme.cheek} opacity="0.65" />
        <ellipse cx="41.5" cy="35" rx="2.5" ry="1.4" fill={theme.cheek} opacity="0.65" />
        {/* Smile */}
        <path d="M28.5 36.5 Q32 40 35.5 36.5" stroke="#9F584A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

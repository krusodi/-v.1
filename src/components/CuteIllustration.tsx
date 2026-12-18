import { useState } from 'react';
import { BookOpen, GraduationCap, Backpack, Star } from 'lucide-react';

export type IllustrationVariant = 'mascot' | 'classroom' | 'attendance' | 'backpack';

const IMAGE_MAP: Record<IllustrationVariant, { src: string; alt: string; gradient: string }> = {
  mascot: {
    src: '/src/assets/images/chibi_login_mascot_1797594882045.jpg',
    alt: 'ตัวละครนักเรียนประถม Chibi น่ารักถือสมุดและดินสอ',
    gradient: 'from-sky-50 via-amber-50/70 to-pink-50',
  },
  classroom: {
    src: '/src/assets/images/chibi_hero_classroom_1797594880947.jpg',
    alt: 'ห้องเรียนประถมศึกษาสดใสพร้อมนักเรียน Chibi',
    gradient: 'from-sky-50 via-emerald-50/60 to-amber-50',
  },
  attendance: {
    src: '/src/assets/images/chibi_attendance_star_1797594880869.jpg',
    alt: 'นักเรียน Chibi ยกมือทักทายพร้อมดาวแห่งความตั้งใจ',
    gradient: 'from-emerald-50 via-teal-50/60 to-amber-50',
  },
  backpack: {
    src: '/src/assets/images/chibi_empty_backpack_1797594880318.jpg',
    alt: 'กระเป๋านักเรียนและอุปกรณ์การเรียนสีพาสเทลน่ารัก',
    gradient: 'from-violet-50 via-sky-50/60 to-pink-50',
  },
};

interface CuteIllustrationProps {
  variant: IllustrationVariant;
  className?: string;
  imgClassName?: string;
}

export default function CuteIllustration({
  variant,
  className = '',
  imgClassName = 'w-full h-full object-cover',
}: CuteIllustrationProps) {
  const [hasError, setHasError] = useState(false);
  const config = IMAGE_MAP[variant];

  const renderFallbackIcon = () => {
    switch (variant) {
      case 'mascot':
        return <GraduationCap className="w-10 h-10 text-sky-500" />;
      case 'classroom':
        return <BookOpen className="w-10 h-10 text-indigo-500" />;
      case 'attendance':
        return <Star className="w-10 h-10 text-amber-500" />;
      case 'backpack':
        return <Backpack className="w-10 h-10 text-rose-500" />;
    }
  };

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${config.gradient} ${className}`}
    >
      {!hasError ? (
        <img
          src={config.src}
          alt={config.alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={imgClassName}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 gap-2 text-center">
          <div className="w-16 h-16 rounded-[18px] bg-white/90 border border-white shadow-sm flex items-center justify-center">
            {renderFallbackIcon()}
          </div>
          <span className="text-xs font-semibold text-slate-500 line-clamp-2">{config.alt}</span>
        </div>
      )}
    </div>
  );
}

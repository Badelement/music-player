import type { Track } from '@/types';

export default function TrackArtwork({
  track,
  size,
  className = '',
}: {
  track: Track;
  size: number;
  className?: string;
}) {
  const fallbackLabel = (track.album || track.title || '?').trim().charAt(0).toUpperCase() || '?';

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-2xl border ${className}`}
      style={{ width: size, height: size }}
    >
      {track.coverUrl ? (
        <div
          className="h-full w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${track.coverUrl})` }}
          aria-label={`${track.album || track.title} cover`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,#2b2b2b,#111111_65%,#090909)] text-sm font-semibold uppercase tracking-[0.2em] text-[#cfcfcf]">
          {fallbackLabel}
        </div>
      )}
    </div>
  );
}

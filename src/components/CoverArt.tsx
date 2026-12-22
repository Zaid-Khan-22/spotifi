import React, { useMemo, useState } from 'react';
import { Music2 } from 'lucide-react';
import { generateCoverDataUri } from '../utils/coverFallback';

interface CoverArtProps {
  src?: string;
  title: string;
  artist?: string;
  className?: string;
  rounded?: string;
  alt?: string;
}

export const CoverArt: React.FC<CoverArtProps> = ({
  src,
  title,
  artist,
  className = 'h-12 w-12',
  rounded = 'rounded-lg',
  alt,
}) => {
  const [errored, setErrored] = useState(false);

  const fallback = useMemo(() => generateCoverDataUri(title, artist), [title, artist]);
  const displaySrc = !src || errored ? fallback : src;

  if (!displaySrc) {
    return (
      <div
        className={`${className} ${rounded} flex shrink-0 items-center justify-center bg-zinc-800 text-zinc-500`}
      >
        <Music2 className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={displaySrc}
      alt={alt ?? title}
      loading="lazy"
      onError={() => {
        if (!errored) setErrored(true);
      }}
      className={`${className} ${rounded} shrink-0 object-cover bg-zinc-800 select-none`}
    />
  );
};

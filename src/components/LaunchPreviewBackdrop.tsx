import { useState } from 'react';
import { getSafeExternalHref } from '../lib/urlUtils';

interface LaunchPreviewBackdropProps {
  url: string;
  widthClass?: string;
}

export function LaunchPreviewBackdrop({
  url,
  widthClass = 'w-3/4 sm:w-[54%]',
}: LaunchPreviewBackdropProps) {
  const [failed, setFailed] = useState(false);
  const safe = getSafeExternalHref(url);

  if (safe === '#' || failed) return null;

  const previewUrl = `https://image.thum.io/get/width/900/crop/520/noanimate/${safe}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 right-0 z-0 overflow-hidden select-none [mask-image:linear-gradient(to_left,black_58%,transparent_100%)] ${widthClass}`}
    >
      <img
        src={previewUrl}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top opacity-25 transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>
  );
}

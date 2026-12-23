import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { BUCKET, STORED } from '../api';

// A photo is either an inline data URL (older rows, no-login mode) or a file in
// private storage, which needs a short-lived signed link.
export function Photo({ src, className, alt = '' }: { src: string; className?: string; alt?: string }) {
  const [url, setUrl] = useState(src.startsWith(STORED) ? '' : src);
  useEffect(() => {
    let live = true;
    if (!src.startsWith(STORED)) { setUrl(src); return; }
    supabase.storage.from(BUCKET).createSignedUrl(src.slice(STORED.length), 3600)
      .then(({ data }) => { if (live && data) setUrl(data.signedUrl); });
    return () => { live = false; };
  }, [src]);
  return url ? <img className={className} src={url} alt={alt} loading="lazy" /> : null;
}

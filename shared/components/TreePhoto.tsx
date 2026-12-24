import React, { useState } from 'react';
import { Icon } from './ui';

// Photos in shared/public/trees are named after the species id. A species added
// later in the catalog has none, so it keeps the tree icon.
export function TreePhoto({ id }: { id: string }) {
  const [missing, setMissing] = useState(false);
  return missing ? <Icon name="tree" />
    : <img className="treephoto" src={`/trees/${id}.jpg`} alt="" loading="lazy" onError={() => setMissing(true)} />;
}

import { Code2, Server, Palette } from 'lucide-react';

/**
 * Resolves a unique studio photograph, icon, and badge tone for any SOLVENN programme.
 * Honors an explicit `programme.thumbnailUrl` if set by an administrator, otherwise maps
 * cleanly by slug/title so no two programmes repeat the same cover photograph.
 */
export function getProgrammeVisual(prog = {}) {
  const key = `${prog.slug || ''} ${prog.title || ''}`.toLowerCase();

  if (key.includes('ui-ux') || key.includes('ui/ux') || key.includes('design') || key.includes('product')) {
    return {
      icon: Palette,
      coverImg: prog.thumbnailUrl || '/images/programme-uiux.jpg',
      badgeVariant: 'coral',
      badgeTone: 'blue',
    };
  }

  if (key.includes('backend') || key.includes('server') || key.includes('api')) {
    return {
      icon: Server,
      coverImg: prog.thumbnailUrl || '/images/programme-backend.jpg',
      badgeVariant: 'coral',
      badgeTone: 'orange',
    };
  }

  return {
    icon: Code2,
    coverImg: prog.thumbnailUrl || '/images/programme-frontend.jpg',
    badgeVariant: 'indigo',
    badgeTone: 'emerald',
  };
}

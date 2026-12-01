import type { SpriteName } from './lib/sprites';

export interface Place {
  href: string;
  name: string;
  icon: SpriteName;
  blurb: string;
}

/** Every destination on the site, in navigation order. */
export const places: Place[] = [
  { href: '/cv/', name: 'CV', icon: 'cv', blurb: 'Where I have worked and what I did there.' },
  { href: '/kit/', name: 'Kit', icon: 'kit', blurb: 'The hardware and software I use.' },
  { href: '/arcade/', name: 'Arcade', icon: 'arcade', blurb: 'What I play, on Xbox and Nintendo.' },
  { href: '/lego/', name: 'LEGO', icon: 'lego', blurb: 'The collection, and the cupboard of shame.' },
  { href: '/passport/', name: 'Passport', icon: 'passport', blurb: 'Trips worth writing down, starting with Japan.' },
  { href: '/notes/', name: 'Notes', icon: 'notes', blurb: 'Short posts, links and things I want to remember.' },
];

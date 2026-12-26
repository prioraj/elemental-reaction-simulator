/**
 * Element & Reaction Configuration
 * --------------------------------
 * Matches the 7 real-world elements and 6 core reactions defined in the
 * Computer Graphics project specification:
 *   1 Fire (Red), 2 Water (Blue), 3 Ice (Cyan/Light Blue), 4 Electric (Purple),
 *   5 Wind (Semi-transparent White/Pale Green), 6 Earth (Yellow/Brown), 7 Nature (Bright Green)
 */

export const ELEMENTS = [
  {
    id: 'fire',
    key: '1',
    name: 'Fire',
    color: '#ff2b2b',
    emissive: '#d61408',
    accent: '#ff8a5b',
    lightColor: '#ff4238',
    icon: '🔥',
    description: 'Solid glowing red sphere',
    material: {
      roughness: 0.32,
      metalness: 0.08,
      emissiveIntensity: 0.85,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'water',
    key: '2',
    name: 'Water',
    color: '#1f7aff',
    emissive: '#0055cc',
    accent: '#7cd4ff',
    lightColor: '#45a3ff',
    icon: '💧',
    description: 'Solid glossy blue sphere',
    material: {
      roughness: 0.14,
      metalness: 0.18,
      emissiveIntensity: 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'ice',
    key: '3',
    name: 'Ice',
    color: '#6ce7ff',
    emissive: '#2cbde6',
    accent: '#dcf9ff',
    lightColor: '#8ef0ff',
    icon: '❄️',
    description: 'Solid light-blue crystal sphere',
    material: {
      roughness: 0.18,
      metalness: 0.25,
      emissiveIntensity: 0.45,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'electric',
    key: '4',
    name: 'Electric',
    color: '#9b4dff',
    emissive: '#7a1fff',
    accent: '#e2b8ff',
    lightColor: '#b366ff',
    icon: '⚡',
    description: 'Solid glowing purple sphere',
    material: {
      roughness: 0.26,
      metalness: 0.32,
      emissiveIntensity: 0.72,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'wind',
    key: '5',
    name: 'Wind',
    color: '#d9ffe6',
    emissive: '#9be7b9',
    accent: '#ffffff',
    lightColor: '#ccffe0',
    icon: '🌀',
    description: 'Semi-transparent pale green sphere',
    material: {
      roughness: 0.22,
      metalness: 0.04,
      emissiveIntensity: 0.4,
      opacity: 0.48,
      transparent: true
    }
  },
  {
    id: 'earth',
    key: '6',
    name: 'Earth',
    color: '#c29248',
    emissive: '#5e3d12',
    accent: '#ffe066',
    lightColor: '#d9aa5b',
    icon: '🪨',
    description: 'Solid yellow-brown stone sphere',
    material: {
      roughness: 0.88,
      metalness: 0.05,
      emissiveIntensity: 0.18,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'nature',
    key: '7',
    name: 'Nature',
    color: '#2be05c',
    emissive: '#148f35',
    accent: '#b8ff6b',
    lightColor: '#4dff79',
    icon: '🌿',
    description: 'Solid bright green sphere',
    material: {
      roughness: 0.36,
      metalness: 0.05,
      emissiveIntensity: 0.45,
      opacity: 1.0,
      transparent: false
    }
  }
];

export const ELEMENT_BY_ID = Object.fromEntries(ELEMENTS.map((el) => [el.id, el]));
export const ELEMENT_BY_KEY = Object.fromEntries(ELEMENTS.map((el) => [el.key, el]));

/**
 * The 6 core elemental reactions shown in the guide and used for previews.
 */
export const REACTIONS = [
  {
    id: 'steam',
    name: 'Steam',
    formula: 'Fire + Water',
    previewPair: ['fire', 'water'],
    badgeColor: '#e8f1ff',
    summary: 'Puff of white smoke; orbs push apart.'
  },
  {
    id: 'melt',
    name: 'Melt',
    formula: 'Fire + Ice',
    previewPair: ['fire', 'ice'],
    badgeColor: '#78eaff',
    summary: 'Splash particles; Ice flashes & shrinks.'
  },
  {
    id: 'shock',
    name: 'Shock',
    formula: 'Water + Electric',
    previewPair: ['water', 'electric'],
    badgeColor: '#d29bff',
    summary: 'Jagged zapping arc links both orbs (1.8s).'
  },
  {
    id: 'burn',
    name: 'Burn',
    formula: 'Fire + Nature',
    previewPair: ['fire', 'nature'],
    badgeColor: '#ff9640',
    summary: 'Rising flames engulf Nature orb (4s).'
  },
  {
    id: 'spread',
    name: 'Spread',
    formula: 'Wind + Any',
    previewPair: ['wind', 'fire'],
    badgeColor: '#baffd2',
    summary: 'Swirling vortex adopts the other color.'
  },
  {
    id: 'block',
    name: 'Block',
    formula: 'Earth + Any',
    previewPair: ['earth', 'water'],
    badgeColor: '#ffe066',
    summary: 'Yellow clink flash; orbs bounce away.'
  }
];

/**
 * Resolves the reaction between two element IDs according to clear priority:
 *  - Earth + Any => Block (Earth resists elemental reactions)
 *  - Wind + Any non-Earth => Spread (tinted by the other element's color)
 *  - Fire + Water => Steam
 *  - Fire + Ice => Melt
 *  - Water + Electric => Shock
 *  - Fire + Nature => Burn
 * Returns null if the pair has no defined reaction.
 */
export function resolveReaction(elemA, elemB) {
  if (!elemA || !elemB || elemA === elemB) return null;

  const pair = new Set([elemA, elemB]);

  // 1. Block (Earth prevents reactions with any other element)
  if (pair.has('earth')) {
    const other = elemA === 'earth' ? elemB : elemA;
    return {
      type: 'block',
      name: 'Block',
      color: '#ffe066',
      otherElement: other,
      elements: [elemA, elemB]
    };
  }

  // 2. Spread (Wind swirls with the color of the other element)
  if (pair.has('wind')) {
    const other = elemA === 'wind' ? elemB : elemA;
    const otherDef = ELEMENT_BY_ID[other];
    return {
      type: 'spread',
      name: 'Spread',
      color: otherDef.color,
      otherElement: other,
      elements: [elemA, elemB]
    };
  }

  // 3. Specific elemental pairs
  if (pair.has('fire') && pair.has('water')) {
    return { type: 'steam', name: 'Steam', color: '#f2f6ff', elements: [elemA, elemB] };
  }
  if (pair.has('fire') && pair.has('ice')) {
    return { type: 'melt', name: 'Melt', color: '#78eaff', elements: [elemA, elemB] };
  }
  if (pair.has('water') && pair.has('electric')) {
    return { type: 'shock', name: 'Shock', color: '#cf92ff', elements: [elemA, elemB] };
  }
  if (pair.has('fire') && pair.has('nature')) {
    return { type: 'burn', name: 'Burn', color: '#ff8a2b', elements: [elemA, elemB] };
  }

  return null;
}

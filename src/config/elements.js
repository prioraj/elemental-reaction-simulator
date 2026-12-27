/**
 * Genshin Impact Element & Reaction System Configuration
 * ------------------------------------------------------
 * Defines the 7 official elements (keys 1–7), persistent auras, and the full
 * reaction matrix covering amplifying, transformative, Anemo/Geo, Dendro
 * multi-step chains (Bloom → Burgeon/Hyperbloom, Quicken → Aggravate/Spread),
 * Frozen → Shatter, and intentional no-reaction feedback.
 */

export const ELEMENTS = [
  {
    id: 'pyro',
    key: '1',
    name: 'Pyro',
    color: '#ff3b28',
    emissive: '#d61808',
    accent: '#ff9666',
    lightColor: '#ff4f33',
    icon: '🔥',
    description: 'Solid glowing red sphere',
    material: {
      roughness: 0.3,
      metalness: 0.08,
      emissiveIntensity: 0.85,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'hydro',
    key: '2',
    name: 'Hydro',
    color: '#1b7fff',
    emissive: '#0050cc',
    accent: '#7cd8ff',
    lightColor: '#45a8ff',
    icon: '💧',
    description: 'Solid glossy blue sphere',
    material: {
      roughness: 0.14,
      metalness: 0.18,
      emissiveIntensity: 0.4,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'cryo',
    key: '3',
    name: 'Cryo',
    color: '#73ecff',
    emissive: '#26bde6',
    accent: '#e0fbff',
    lightColor: '#99f3ff',
    icon: '❄️',
    description: 'Solid cyan / light-blue sphere',
    material: {
      roughness: 0.18,
      metalness: 0.25,
      emissiveIntensity: 0.48,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'electro',
    key: '4',
    name: 'Electro',
    color: '#a14dff',
    emissive: '#781aff',
    accent: '#e6baff',
    lightColor: '#bc6eff',
    icon: '⚡',
    description: 'Solid glowing purple sphere',
    material: {
      roughness: 0.26,
      metalness: 0.32,
      emissiveIntensity: 0.74,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'anemo',
    key: '5',
    name: 'Anemo',
    color: '#b8ffde',
    emissive: '#6fe0b5',
    accent: '#f2fff9',
    lightColor: '#a6ffd8',
    icon: '🌀',
    description: 'Semi-transparent pale green/white sphere',
    material: {
      roughness: 0.2,
      metalness: 0.05,
      emissiveIntensity: 0.44,
      opacity: 0.48,
      transparent: true
    }
  },
  {
    id: 'geo',
    key: '6',
    name: 'Geo',
    color: '#f2b632',
    emissive: '#8f5a08',
    accent: '#ffe885',
    lightColor: '#ffd257',
    icon: '🪨',
    description: 'Solid yellow / amber stone sphere',
    material: {
      roughness: 0.76,
      metalness: 0.14,
      emissiveIntensity: 0.28,
      opacity: 1.0,
      transparent: false
    }
  },
  {
    id: 'dendro',
    key: '7',
    name: 'Dendro',
    color: '#34e84c',
    emissive: '#139428',
    accent: '#c2ff6b',
    lightColor: '#59ff6e',
    icon: '🌿',
    description: 'Solid bright green sphere',
    material: {
      roughness: 0.35,
      metalness: 0.05,
      emissiveIntensity: 0.48,
      opacity: 1.0,
      transparent: false
    }
  }
];

export const ELEMENT_BY_ID = Object.fromEntries(ELEMENTS.map((el) => [el.id, el]));
export const ELEMENT_BY_KEY = Object.fromEntries(ELEMENTS.map((el) => [el.key, el]));

export const SWIRLABLE = new Set(['pyro', 'hydro', 'cryo', 'electro']);

/**
 * Visual metadata for persistent auras rendered as glowing timer rings on orbs.
 */
export const AURA_STYLES = {
  burning: { label: 'Burning', color: '#ff7a24', duration: 4.5 },
  frozen: { label: 'Frozen', color: '#8af2ff', duration: 4.5 },
  electroCharged: { label: 'Electro-Charged', color: '#c48aff', duration: 3.6 },
  quicken: { label: 'Quicken', color: '#9dff4a', duration: 6.0 }
};

/**
 * Complete reaction cheatsheet groups used by the HUD guide (toggle with H).
 */
export const REACTION_GROUPS = [
  {
    title: 'Core & Transformative',
    items: [
      { id: 'vaporize', name: 'Vaporize', formula: 'Pyro + Hydro', previewPair: ['pyro', 'hydro'], color: '#edf4ff', summary: 'White steam puff; push apart.' },
      { id: 'melt', name: 'Melt', formula: 'Pyro + Cryo', previewPair: ['pyro', 'cryo'], color: '#80eeff', summary: 'Splash burst; Cryo flashes & shrinks.' },
      { id: 'overloaded', name: 'Overloaded', formula: 'Pyro + Electro', previewPair: ['pyro', 'electro'], color: '#ff794d', summary: 'Fiery purple/orange blast + knockback.' },
      { id: 'frozen', name: 'Frozen', formula: 'Hydro + Cryo', previewPair: ['hydro', 'cryo'], color: '#99f5ff', summary: 'Encases orb in translucent ice shell.' },
      { id: 'shatter', name: 'Shatter', formula: 'Frozen + Geo', previewPair: ['frozen', 'geo'], color: '#e6fbff', summary: 'Ice shell explodes into shards.' },
      { id: 'electroCharged', name: 'Electro-Charged', formula: 'Hydro + Electro', previewPair: ['hydro', 'electro'], color: '#c98aff', summary: 'Arcing lightning (1.8s) + aura.' },
      { id: 'superconduct', name: 'Superconduct', formula: 'Cryo + Electro', previewPair: ['cryo', 'electro'], color: '#b8b8ff', summary: 'Icy-purple shockwave burst.' },
      { id: 'burning', name: 'Burning', formula: 'Pyro + Dendro', previewPair: ['pyro', 'dendro'], color: '#ff9033', summary: 'Rising orange flames (4.5s aura).' }
    ]
  },
  {
    title: 'Anemo & Geo',
    items: [
      { id: 'swirl', name: 'Swirl', formula: 'Anemo + P/H/C/E', previewPair: ['anemo', 'pyro'], color: '#9effd3', summary: 'Vortex adopts absorbed element color.' },
      { id: 'crystallize', name: 'Crystallize', formula: 'Geo + P/H/C/E', previewPair: ['geo', 'hydro'], color: '#ffe066', summary: 'Spawns colored shield shard crystal.' }
    ]
  },
  {
    title: 'Dendro Multi-Step Chains',
    items: [
      { id: 'bloom', name: 'Bloom', formula: 'Hydro + Dendro', previewPair: ['hydro', 'dendro'], color: '#5eff7c', summary: 'Spawns floating Dendro Core seed.' },
      { id: 'burgeon', name: 'Burgeon', formula: 'Core + Pyro', previewPair: ['core', 'pyro'], color: '#ff942e', summary: 'Large AoE orange/green blast.' },
      { id: 'hyperbloom', name: 'Hyperbloom', formula: 'Core + Electro', previewPair: ['core', 'electro'], color: '#b76dff', summary: 'Homing green/purple beam projectile.' },
      { id: 'quicken', name: 'Quicken', formula: 'Electro + Dendro', previewPair: ['electro', 'dendro'], color: '#a8ff4d', summary: 'Applies pulsing Quicken aura (6s).' },
      { id: 'aggravate', name: 'Aggravate', formula: 'Quicken + Electro', previewPair: ['quicken', 'electro'], color: '#d08aff', summary: 'Bright purple spark burst.' },
      { id: 'spread', name: 'Spread', formula: 'Quicken + Dendro', previewPair: ['quicken', 'dendro'], color: '#6eff6b', summary: 'Bright green spark burst.' }
    ]
  }
];

/**
 * Resolves a reaction triggered by a floating Dendro Core touching an element.
 */
export function resolveCoreReaction(elementId) {
  if (elementId === 'pyro') {
    return { type: 'burgeon', name: 'Burgeon', color: '#ff8a2b', elements: ['dendroCore', 'pyro'] };
  }
  if (elementId === 'electro') {
    return { type: 'hyperbloom', name: 'Hyperbloom', color: '#b66bff', elements: ['dendroCore', 'electro'] };
  }
  return null;
}

/**
 * Resolves an elemental reaction between two elements, taking into account
 * persistent target auras (Frozen → Shatter, Quicken → Aggravate/Spread).
 *
 * Returns a reaction descriptor object, or `{ type: 'none', name: 'No Reaction', color: '#9aa4b8' }`
 * for intentionally ignored pairs (same-element, Anemo+Geo, Anemo+Dendro, Geo+Dendro).
 */
export function resolveReaction(elemA, elemB, auraA = null, auraB = null) {
  if (!elemA || !elemB) return null;

  // 1. Check aura-gated follow-up reactions first (highest priority!)
  const hasFrozen = auraA === 'frozen' || auraB === 'frozen';
  if (hasFrozen && (elemA === 'geo' || elemB === 'geo')) {
    return {
      type: 'shatter',
      name: 'Shatter',
      color: '#d8fbff',
      elements: ['frozen', 'geo'],
      consumesAura: 'frozen'
    };
  }

  const hasQuicken = auraA === 'quicken' || auraB === 'quicken';
  if (hasQuicken && (elemA === 'electro' || elemB === 'electro')) {
    // Only trigger Aggravate if the other partner isn't strictly creating fresh Quicken
    const nonElectro = elemA === 'electro' ? elemB : elemA;
    if (nonElectro !== 'dendro' || hasQuicken) {
      return {
        type: 'aggravate',
        name: 'Aggravate',
        color: '#cf82ff',
        elements: ['quicken', 'electro']
      };
    }
  }
  if (hasQuicken && (elemA === 'dendro' || elemB === 'dendro')) {
    const nonDendro = elemA === 'dendro' ? elemB : elemA;
    if (nonDendro !== 'electro' || hasQuicken) {
      return {
        type: 'spread',
        name: 'Spread',
        color: '#6dff6b',
        elements: ['quicken', 'dendro']
      };
    }
  }

  // 2. Same-element pairs intentionally fizzle
  if (elemA === elemB) {
    return { type: 'none', name: 'No Reaction', color: '#9aa4b8', elements: [elemA, elemB] };
  }

  const pair = new Set([elemA, elemB]);

  // 3. Explicit non-reacting trios: Anemo+Geo, Anemo+Dendro, Geo+Dendro
  if (
    (pair.has('anemo') && pair.has('geo')) ||
    (pair.has('anemo') && pair.has('dendro')) ||
    (pair.has('geo') && pair.has('dendro'))
  ) {
    return { type: 'none', name: 'No Reaction', color: '#9aa4b8', elements: [elemA, elemB] };
  }

  // 4. Anemo + (Pyro / Hydro / Cryo / Electro) => Swirl
  if (pair.has('anemo')) {
    const absorbed = elemA === 'anemo' ? elemB : elemA;
    if (SWIRLABLE.has(absorbed)) {
      return {
        type: 'swirl',
        name: 'Swirl',
        color: ELEMENT_BY_ID[absorbed].color,
        absorbedElement: absorbed,
        elements: ['anemo', absorbed]
      };
    }
  }

  // 5. Geo + (Pyro / Hydro / Cryo / Electro) => Crystallize
  if (pair.has('geo')) {
    const absorbed = elemA === 'geo' ? elemB : elemA;
    if (SWIRLABLE.has(absorbed)) {
      return {
        type: 'crystallize',
        name: 'Crystallize',
        color: ELEMENT_BY_ID[absorbed].color,
        absorbedElement: absorbed,
        elements: ['geo', absorbed]
      };
    }
  }

  // 6. Core / Transformative / Amplifying / Dendro Chain starters
  if (pair.has('pyro') && pair.has('hydro')) {
    return { type: 'vaporize', name: 'Vaporize', color: '#f2f7ff', elements: [elemA, elemB] };
  }
  if (pair.has('pyro') && pair.has('cryo')) {
    return { type: 'melt', name: 'Melt', color: '#7eeeff', elements: [elemA, elemB] };
  }
  if (pair.has('pyro') && pair.has('electro')) {
    return { type: 'overloaded', name: 'Overloaded', color: '#ff7b4a', elements: [elemA, elemB] };
  }
  if (pair.has('hydro') && pair.has('cryo')) {
    return { type: 'frozen', name: 'Frozen', color: '#8ef5ff', elements: [elemA, elemB] };
  }
  if (pair.has('hydro') && pair.has('electro')) {
    return { type: 'electroCharged', name: 'Electro-Charged', color: '#c888ff', elements: [elemA, elemB] };
  }
  if (pair.has('cryo') && pair.has('electro')) {
    return { type: 'superconduct', name: 'Superconduct', color: '#b8baff', elements: [elemA, elemB] };
  }
  if (pair.has('pyro') && pair.has('dendro')) {
    return { type: 'burning', name: 'Burning', color: '#ff8a2b', elements: [elemA, elemB] };
  }
  if (pair.has('hydro') && pair.has('dendro')) {
    return { type: 'bloom', name: 'Bloom', color: '#5eff78', elements: [elemA, elemB] };
  }
  if (pair.has('electro') && pair.has('dendro')) {
    return { type: 'quicken', name: 'Quicken', color: '#a8ff4d', elements: [elemA, elemB] };
  }

  return { type: 'none', name: 'No Reaction', color: '#9aa4b8', elements: [elemA, elemB] };
}

// The company roster. Each agent owns one stage of the delivery pipeline.
export const AGENTS = [
  {
    id: 'jarvis',
    name: 'J.A.R.V.I.S.',
    role: 'Director of Operations',
    glyph: '◈',
    accent: '#d0aa55',
    tagline: 'Runs the company. Routes intent to the right agent.',
  },
  {
    id: 'nova',
    name: 'NOVA',
    role: 'Product Lead',
    glyph: '✦',
    accent: '#8aa4cc',
    tagline: 'Turns vague directives into shippable scope.',
  },
  {
    id: 'vector',
    name: 'VECTOR',
    role: 'Systems Architect',
    glyph: '⬡',
    accent: '#4ec98a',
    tagline: 'Designs modules, contracts and file topology.',
  },
  {
    id: 'forge',
    name: 'FORGE',
    role: 'Principal Engineer',
    glyph: '⌬',
    accent: '#c9835a',
    tagline: 'Writes the code. All of it.',
  },
  {
    id: 'sentry',
    name: 'SENTRY',
    role: 'Quality Sentinel',
    glyph: '◎',
    accent: '#e2685f',
    tagline: 'Runs the checks. Trusts nothing it did not execute.',
  },
  {
    id: 'atlas',
    name: 'ATLAS',
    role: 'Delivery Officer',
    glyph: '▲',
    accent: '#2f9e9e',
    tagline: 'Packages the build and writes the handoff.',
  },
];

export const STAGES = [
  { id: 'intake', name: 'INTAKE', agent: 'jarvis', blurb: 'Parse the directive' },
  { id: 'product', name: 'PRODUCT', agent: 'nova', blurb: 'Lock the scope' },
  { id: 'architecture', name: 'ARCHITECTURE', agent: 'vector', blurb: 'Design the system' },
  { id: 'engineering', name: 'ENGINEERING', agent: 'forge', blurb: 'Write the code' },
  { id: 'quality', name: 'QUALITY', agent: 'sentry', blurb: 'Execute the checks' },
  { id: 'delivery', name: 'DELIVERY', agent: 'atlas', blurb: 'Package the handoff' },
];

export const agentById = (id) => AGENTS.find((a) => a.id === id);
export const stageById = (id) => STAGES.find((s) => s.id === id);

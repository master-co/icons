// Explicit notices retained from the initial design study. Being selected as a
// pilot or compared with an external icon does not create source attribution.
// New independently authored drawings need no third-party entry here.
// A filled state fills its study's outline at the painted edge, so it keeps the
// same notice.
export const preservedNotices = Object.freeze(Object.fromEntries([
  'arrow-right', 'check', 'search', 'home', 'folder', 'file-text',
  'calendar', 'settings', 'bell', 'user', 'heart', 'star',
  'heart-filled', 'star-filled',
].map(name => [name, 'Copyright (c) 2025 Hugeicons'])));

// Craft 01 deliberately develops Lucide's horn/grip and interlocking-hand
// construction. Retain attribution conservatively despite rewritten geometry.
import atlasSources from './atlas-provenance.json' with {type:'json'};
import rebuildSources from './rebuild-provenance.json' with {type:'json'};
export const adaptedSources=Object.freeze({...atlasSources,...rebuildSources,
'hand-coins':{
  ...atlasSources['hand-heart'],
  modifications:'Shared palm, thumb and cuff from hand-heart. Two separated coins replace the heart.',
},
'search-x':{
  kind:'adapted-redraw',author:'Hugeicons',license:'MIT',
  copyright:'Copyright (c) 2025 Hugeicons',
  commit:'834e28d965946c1ee60d080027fe9dae4adc58d0',
  reference:'https://github.com/hugeicons/hugeicons/blob/834e28d965946c1ee60d080027fe9dae4adc58d0/icons/search-01.svg',
  licenseFile:'licenses/hugeicons-MIT.txt',
  modifications:'Shared the search study’s lens and handle and fitted an optical cross inside the lens.',
},
contract:{
  ...rebuildSources.signature,
  modifications:'The handwritten initial and shoulder are optically fitted and simplified to fit the folded document at native sizes.',
},...Object.fromEntries(['megaphone','handshake','layers'].map(name=>[name,{
  kind:'adapted-redraw',author:'Lucide Icons and Contributors',license:'ISC',
  copyright:'Copyright (c) 2026 Lucide Icons and Contributors',
  commit:'55782beff3a0133df79c417eb68f96e8f19e2404',
  reference:`https://github.com/lucide-icons/lucide/blob/55782beff3a0133df79c417eb68f96e8f19e2404/icons/${name}.svg`,
  licenseFile:'licenses/lucide.txt',
  modifications:name==='layers'?'Reconstructed equal-width sheet returns, local apex curves, native proportions and corner treatments.':'Redrawn curves, proportions, joins and corner-specific construction in Master native geometry; handshake internal seam simplified at 16px.',
}]))});

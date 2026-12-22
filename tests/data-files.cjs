// Same entry points for all tests. Full fixtures populate the cache, but a
// build still selects only the packs for its requested visibility.
const volumes=[1,2,3,4,5];
const common=['data/manifest','volumes','data/images','data/cross-profiles','data/cards-catalog','data/appendices',
  'data/external-art','data/card-topics','data/visibility','data/legacy-anchors',
  'typography','research','archive','reader','icons','records'];
const files=(cycles=volumes,full=true)=>[
  ...common,...cycles.map(c=>'data/entries-c'+c),...(full?['data/entries-full']:[])
];
module.exports={volumes,files};

// Shared semantic checks for a CampusBuildingContract/v1 packet. Referenced
// values remain in one source document; drawing and compiler resolve the same
// JSON pointer rather than keeping independent metric copies.
export function resolveFeature(feature,documents){
  const document=documents[feature.input.document];
  if(!document)throw Error('Missing feature document '+feature.input.document);
  return feature.input.pointer.split('/').slice(1).reduce((value,key)=>value?.[key.replace(/~1/g,'/').replace(/~0/g,'~')],document);
}
export function validateBuildingContract(contract,documents){
  if(contract.schema!=='CampusBuildingContract/v1'||contract.frame.units!=='metres')throw Error('Invalid building contract/frame');
  if(contract.review.status!=='approved'||!Number.isInteger(contract.review.revision)||contract.review.revision<1)throw Error('Building sketch approval missing');
  const ids=new Set(),sources=new Set(contract.sources.map(s=>s.id));
  for(const source of contract.sources)if(!/^[a-f0-9]{64}$/.test(source.sha256))throw Error('Source identity missing '+source.id);
  function finite(value){if(typeof value==='number'&&!Number.isFinite(value))throw Error('Nonfinite feature');if(Array.isArray(value))value.forEach(finite);else if(value&&typeof value==='object')Object.values(value).forEach(finite);}
  for(const feature of contract.features){
    if(ids.has(feature.id))throw Error('Duplicate feature '+feature.id);ids.add(feature.id);
    if(!feature.sources.every(id=>sources.has(id)))throw Error('Unknown source '+feature.id);
    if(!['measured','photo-observed','user-directed','estimated','unknown'].includes(feature.classification))throw Error('Feature classification missing');
    const value=resolveFeature(feature,documents);if(value===undefined)throw Error('Missing feature '+feature.id);finite(value);
    if(feature.kind==='opening-schedule'){
      const openings=new Set();for(const o of value){if(openings.has(o.id)||!(o.y[1]>o.y[0])||!((o.v??o.u)[1]>(o.v??o.u)[0]))throw Error('Invalid opening '+o.id);openings.add(o.id);}
    }
  }
  return contract;
}

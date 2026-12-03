"""Assemble OSM member chains by node identity, retaining holes and provenance."""
import xml.etree.ElementTree as ET
from campus_crs import project
from shapely.geometry import Polygon
from shapely.ops import unary_union
def tags(element):return {t.get('k'):t.get('v') for t in element.findall('tag')}
def provenance(e):return dict(type=e.tag,id=e.get('id'),version=e.get('version'),timestamp=e.get('timestamp'),tags=tags(e))
def load(*paths):
 nodes={};ways={};relations={}
 for path in paths:
  if not path.exists():continue
  for e in ET.parse(path).getroot():
   if e.tag=='node':nodes[e.get('id')]=e
   elif e.tag=='way':ways[e.get('id')]=e
   elif e.tag=='relation':relations[e.get('id')]=e
 return nodes,ways,relations
def assemble(rel,nodes,ways):
 rings={};missing=[]
 for role in ['outer','inner']:
  chains=[]
  for member in rel.findall('member'):
   if member.get('type')!='way' or (member.get('role') or 'outer')!=role:continue
   way=ways.get(member.get('ref'))
   if way is None:missing.append('way/'+member.get('ref'));continue
   refs=[n.get('ref') for n in way.findall('nd')]
   if any(n not in nodes for n in refs):missing.append('nodes for way/'+member.get('ref'));continue
   chains.append(refs)
  closed=[]
  while chains:
   chain=chains.pop()
   while chain[0]!=chain[-1]:
    for i,other in enumerate(chains):
     if chain[-1]==other[0]:chain+=other[1:]
     elif chain[-1]==other[-1]:chain+=other[-2::-1]
     elif chain[0]==other[-1]:chain=other[:-1]+chain
     elif chain[0]==other[0]:chain=other[:0:-1]+chain
     else:continue
     chains.pop(i);break
    else:missing.append('unclosed '+role+' chain');break
   if chain[0]==chain[-1]:closed.append([project(float(nodes[n].get('lat')),float(nodes[n].get('lon'))) for n in chain])
  rings[role]=closed
 if missing:return None,missing
 outers=unary_union([Polygon(p) for p in rings['outer']]);inners=unary_union([Polygon(p) for p in rings['inner']])
 return outers.difference(inners),[]

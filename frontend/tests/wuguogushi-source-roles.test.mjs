import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogPeople } from '../src/person-catalog.ts';
import { relationshipNodes, personRelationships, relationshipsForPerson, relationshipNeighborhood } from '../src/relationships.ts';

const roles = [
  'wu-zhu-jin-yao-wuguo-source-role', 'wu-zhu-jin-zhike-wuguo-source-role',
  'nantang-zhigao-night-attending-wife-wuguo-source-role', 'wu-yang-meng-zhou-ben-daughter-wuguo-source-role',
  'nantang-zhigao-dream-wife-wuguo-source-role', 'nantang-li-yu-beloved-zhou-wuguo-source-role',
  'later-tang-jiqing-princess-wuguo-source-role',
];
test('ambiguous Wuguo roles stay source roles and derive the same edge at both endpoints', () => {
  assert.equal(catalogPeople.length, 506);
  for (const id of roles) {
    assert(!catalogPeople.some(p => p.id === id));
    const node = relationshipNodes.find(n => n.id === id);
    assert(node, id); assert.equal(node.identityKind, 'source-role'); assert.equal(node.external, true);
    const edges = personRelationships.filter(e => e.from === id || e.to === id);
    assert(edges.length, id);
    for (const edge of edges) {
      assert.equal(edge.direction, 'undirected', edge.id);
      for (const endpoint of [edge.from, edge.to]) {
        assert(relationshipsForPerson(endpoint).some(e => e.id === edge.id), `${edge.id}/${endpoint}`);
      }
    }
  }
});
test('princess-title comparison does not become Meng Chang personal service or kinship', () => {
  const id = 'later-tang-jiqing-princess-wuguo-source-role';
  const edges = personRelationships.filter(e => e.from === id || e.to === id);
  assert.equal(edges.length, 1);
  assert.equal(edges[0].kind, 'comparison');
  assert.equal(edges[0].to, 'tang-princess-qionghua');
  assert.equal(edges[0].sources.length, 3);
  assert(!personRelationships.some(e => [e.from, e.to].includes(id) && [e.from, e.to].includes('meng-chang')));
  const graph = relationshipNeighborhood(id);
  assert(graph.relationships.every(e => e.kind === 'comparison'));
});

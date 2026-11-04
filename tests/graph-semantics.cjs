// Verify that graph identities retain their semantic types across demo phases.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
let currentElements = [];
const element = () => ({ append() {}, after() {}, setAttribute() {} });
const container = { ...element(), dataset: { presentation: 'true' }, clientWidth: 600 };
const context = {
  window: { translateSiteText: text => text },
  document: { createElement: element },
  ResizeObserver: class { observe() {} },
  cytoscape: () => ({
    elements: () => ({ length: currentElements.length, remove() { currentElements = []; } }),
    add(elements) { currentElements = elements; }, resize() {}, fit() {}
  })
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../cobra-graph.js'), 'utf8'), context);
const graph = context.window.createCobraGraph(container);
const identities = new Map();
for (const call of ['feed', 'admin']) {
  for (let phase = 0; phase < 3; phase++) {
    graph.showPhase(call, phase);
    const nodes = currentElements.filter(item => item.data.type);
    const ids = new Set(nodes.map(node => node.data.id));
    for (const { data } of nodes) {
      assert.ok(['value', 'operation', 'function', 'sink'].includes(data.type));
      if (identities.has(data.id)) assert.deepEqual(identities.get(data.id), [data.type, data.label]);
      identities.set(data.id, [data.type, data.label]);
    }
    for (const { data } of currentElements.filter(item => item.data.source)) {
      assert.ok(ids.has(data.source) && ids.has(data.target), 'Each edge connects existing program entities');
    }
    if (call === 'admin' && phase === 2) assert.equal(nodes.length, 0, 'No-path result is not a program node');
    if (call === 'feed' && phase === 2) assert.ok(nodes.every(node => ['value', 'sink'].includes(node.data.type)));
  }
}
assert.deepEqual(identities.get('query-sink'), ['sink', '$db->query(…)']);
console.log('Six graph states passed identity, type, and edge checks.');

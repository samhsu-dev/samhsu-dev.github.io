window.createCobraGraph = function createCobraGraph(container) {
  const translate = window.translateSiteText;
  const presentation = container.dataset.presentation === 'true';
  const types = {
    value: { shape: 'ellipse', label: 'Data value' },
    operation: { shape: 'diamond', label: 'Operation' },
    function: { shape: 'round-rectangle', label: 'Function' },
    sink: { shape: 'hexagon', label: 'Sensitive operation' }
  };
  function elements(model) {
    const nodes = model.nodes.map(([id, label, type, x, y, state = '']) => ({
      data: { id, label, type }, position: { x, y }, classes: state
    }));
    const edges = model.edges.map(([source, target, state = '']) => ({
      data: { id: `${source}-${target}`, source, target }, classes: state
    }));
    return [...nodes, ...edges];
  }
  function dependencies() {
    return { relation: 'Arrows: value dependencies', nodes: [
      ['action-value', '$action', 'value', 100, 25, 'unresolved'],
      ['suffix-value', '"_controller"', 'value', 320, 25],
      ['concat-operation', translate('Concatenate'), 'operation', 210, 110],
      ['target-value', '$target', 'value', 210, 195, 'unresolved'],
      ['dynamic-call', translate('Dynamic call'), 'operation', 210, 280]
    ], edges: [['action-value', 'concat-operation'], ['suffix-value', 'concat-operation'],
      ['concat-operation', 'target-value'], ['target-value', 'dynamic-call']] };
  }
  function callPaths(context) {
    if (context === 'admin') return { relation: 'Arrows: function calls', nodes: [
      ['controller-function', 'controller', 'function', 210, 60],
      ['admin-function', 'admin_controller', 'function', 210, 160]
    ], edges: [['controller-function', 'admin-function']] };
    return { relation: 'Arrows: candidate calls', nodes: [
      ['controller-function', 'controller', 'function', 210, 20],
      ['feed-function', 'feed_controller', 'function', 210, 105],
      ['mysql-function', 'MySqlEngine::\ninsert_feed', 'function', 90, 190],
      ['other-function', 'OtherSqlEngine::\ninsert_feed', 'function', 330, 190],
      ['query-sink', '$db->query(…)', 'sink', 90, 280],
      ['other-sink', translate('Other sink\n(body omitted)'), 'sink', 330, 280]
    ], edges: [['controller-function', 'feed-function'], ['feed-function', 'mysql-function'],
      ['feed-function', 'other-function'], ['mysql-function', 'query-sink'], ['other-function', 'other-sink']] };
  }
  function dataFlow(context) {
    if (context === 'admin') return { relation: 'Arrows: data flow', nodes: [], edges: [],
      message: 'No candidate path to the shown SQL operation in this context.' };
    return { relation: 'Arrows: data flow', nodes: [
      ['request-value', '$_GET["data"]', 'value', 210, 20, 'tainted'],
      ['feed-data-value', '$data\n(feed_controller)', 'value', 210, 88, 'tainted'],
      ['mysql-argument-value', '$value\n(insert_feed)', 'value', 210, 156, 'tainted'],
      ['sql-value', '$sql', 'value', 210, 224, 'tainted'],
      ['query-sink', '$db->query(…)', 'sink', 210, 292, 'tainted']
    ], edges: [['request-value', 'feed-data-value', 'tainted'], ['feed-data-value', 'mysql-argument-value', 'tainted'],
      ['mysql-argument-value', 'sql-value', 'tainted'], ['sql-value', 'query-sink', 'tainted']] };
  }
  const typeStyles = Object.entries(types).map(([type, definition]) => ({
    selector: `node[type="${type}"]`, style: { shape: definition.shape }
  }));
  const graph = cytoscape({
    container, elements: [], layout: { name: 'preset' }, autoungrabify: true,
    autounselectify: true, boxSelectionEnabled: false, userZoomingEnabled: false, userPanningEnabled: false,
    style: [
      { selector: 'node', style: { label: 'data(label)', width: 190, height: 50,
        'background-color': '#f5f7fa', 'border-width': 1.5, 'border-color': '#8796a7', color: '#263d54',
        'font-size': presentation ? 18 : 15, 'font-family': 'system-ui, sans-serif',
        'text-valign': 'center', 'text-halign': 'center', 'text-wrap': 'wrap' } },
      ...typeStyles,
      { selector: 'node[type="operation"]', style: { width: 196, height: 66 } },
      { selector: 'edge', style: { width: 1.8, 'curve-style': 'bezier', 'target-arrow-shape': 'triangle',
        'line-color': '#667c93', 'target-arrow-color': '#667c93' } },
      { selector: 'node.unresolved', style: { 'border-style': 'dashed', 'border-color': '#89631e', 'background-color': '#fcf8ed' } },
      { selector: 'node.tainted', style: { 'background-color': '#fbefef', 'border-color': '#a6192e' } },
      { selector: 'edge.tainted', style: { 'line-color': '#a6192e', 'target-arrow-color': '#a6192e', width: 2 } }
    ]
  });
  const legend = document.createElement('div');
  legend.className = 'graph-legend';
  function legendItem(type) {
    const item = document.createElement('span');
    const symbol = document.createElement('i');
    symbol.className = `graph-symbol ${type}`;
    symbol.setAttribute('aria-hidden', 'true');
    item.append(symbol, translate(types[type].label));
    return item;
  }
  legend.append(...Object.keys(types).map(legendItem));
  const relation = document.createElement('p');
  relation.className = 'graph-relation';
  legend.append(relation);
  container.after(legend);
  const message = document.createElement('p');
  message.className = 'graph-empty';
  message.setAttribute('role', 'status');
  container.append(message);
  function fit() {
    if (!graph.elements().length || !container.clientWidth) return;
    graph.resize();
    graph.fit(undefined, 10);
  }
  function showPhase(context, phase) {
    const builders = [dependencies, callPaths, dataFlow];
    const model = builders[phase](context);
    graph.elements().remove();
    graph.add(elements(model));
    message.textContent = model.message ? translate(model.message) : '';
    message.hidden = !model.message;
    relation.textContent = `${translate(model.relation)} · ${translate('Dashed: unresolved value; red: tainted flow')}`;
    fit();
  }
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(container);
  return { showPhase, fit };
};

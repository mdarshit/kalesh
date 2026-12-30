function pageRender({ files, board, props }) {
  class DCLogic { constructor(p) { this.props = p || {}; } }
  const parsed = {};
  const parse = (name) => {
    if (parsed[name]) return parsed[name];
    const doc = new DOMParser().parseFromString(files[name], 'text/html');
    const script = doc.querySelector('script[data-dc-script]');
    const spec = JSON.parse(script.getAttribute('data-props') || '{}');
    const C = new Function('DCLogic', script.textContent + '\nreturn Component;')(DCLogic);
    return (parsed[name] = { doc, xdc: doc.querySelector('x-dc'), spec, C });
  };
  const lookup = (p, scope) => p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
  const whole = /^\s*\{\{\s*([\w.$]+)\s*\}\}\s*$/;
  const raw = (v, scope) => { const m = v.match(whole); return m ? lookup(m[1], scope) : interp(v, scope); };
  const interp = (s, scope) => s.replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (_, p) => { const v = lookup(p, scope); if (v === undefined) problems.push('undefined ' + p); return v == null ? '' : String(v); });
  const problems = [];
  const head = new Set();
  const expand = (node, scope) => {
    if (node.nodeType === 3) return [document.createTextNode(interp(node.textContent, scope))];
    if (node.nodeType !== 1) return [];
    const tag = node.localName;
    if (tag === 'helmet') { for (const c of node.children) head.add(c.outerHTML); return []; }
    if (tag === 'sc-for') {
      const list = raw(node.getAttribute('list'), scope) || [];
      const as = node.getAttribute('as');
      const out = [];
      for (const item of list) for (const c of node.childNodes) out.push(...expand(c, { ...scope, [as]: item }));
      return out;
    }
    if (tag === 'sc-if') return raw(node.getAttribute('value'), scope) ? [...node.childNodes].flatMap((c) => expand(c, scope)) : [];
    if (tag === 'dc-import') {
      const p = {};
      for (const a of node.attributes) if (a.name !== 'name' && !a.name.startsWith('hint-')) p[a.name] = raw(a.value, scope);
      return [component(node.getAttribute('name') + '.dc.html', p)];
    }
    const el = document.importNode(node, false);
    for (const a of [...el.attributes]) {
      if (a.name.startsWith('hint-')) el.removeAttribute(a.name);
      else if (a.value.includes('{{')) el.setAttribute(a.name, interp(a.value, scope));
    }
    for (const c of node.childNodes) el.append(...expand(c, scope));
    return [el];
  };
  const component = (name, props) => {
    const { xdc, spec, C } = parse(name);
    const full = {};
    for (const [k, v] of Object.entries(spec)) if (!k.startsWith('$') && v && 'default' in v) full[k] = v.default;
    Object.assign(full, props);
    const vals = new C(full).renderVals();
    const wrap = document.createElement('div');
    wrap.style.display = 'contents';
    for (const c of xdc.childNodes) wrap.append(...expand(c, vals));
    return wrap;
  };
  const root = component(board, props);
  for (const h of head) document.head.insertAdjacentHTML('beforeend', h);
  document.body.style.margin = '0';
  document.body.append(root);
  return problems.slice(0, 10);
}
module.exports = { pageRender };

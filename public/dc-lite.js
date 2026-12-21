/*
 * dc-lite — a tiny runtime for the portfolio pages.
 * Each page keeps its markup in <template id="dc-template"> and its logic in
 * <script type="text/x-dc">. This file renders the template with the values
 * from the page's Component.renderVals(), re-renders on setState, and patches
 * the live DOM in place so hover states, focus and CSS animations survive.
 */
(function () {
  'use strict';

  // ---------- Component base class ----------
  class DCLogic {
    constructor(props) {
      this.props = props || {};
      this.state = {};
      this.__queued = false;
    }
    setState(partial) {
      const next = typeof partial === 'function' ? partial(this.state, this.props) : partial;
      if (next && typeof next === 'object') this.state = Object.assign({}, this.state, next);
      if (!this.__queued && this.__render) {
        this.__queued = true;
        requestAnimationFrame(() => { this.__queued = false; this.__render(); });
      }
    }
    renderVals() { return {}; }
  }
  window.DCLogic = DCLogic;

  // ---------- holes ----------
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const ONE_HOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function lookup(expr, scope) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    if (/^(['"]).*\1$/.test(expr)) return expr.slice(1, -1);
    let v = scope;
    for (const part of expr.split('.')) {
      if (v == null) return undefined;
      v = v[part];
    }
    return v;
  }
  function interpolate(str, scope) {
    return str.replace(HOLE, (_, e) => {
      const v = lookup(e, scope);
      return v == null ? '' : String(v);
    });
  }

  // ---------- template -> virtual nodes ----------
  // vnode: {t:'text', v} | {t:'el', tag, ns, attrs:{}, ev:{}, kids:[]}
  function build(node, scope, out) {
    if (node.nodeType === 3) {
      const v = node.nodeValue;
      out.push({ t: 'text', v: v.indexOf('{{') >= 0 ? interpolate(v, scope) : v });
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.localName;

    if (tag === 'sc-if') {
      const on = !!lookup((node.getAttribute('value') || '').replace(/^\s*\{\{|\}\}\s*$/g, ''), scope);
      const box = { t: 'el', tag: 'dc-if', ns: null, attrs: { style: 'display:contents' }, ev: {}, kids: [] };
      if (on) for (const c of node.childNodes) build(c, scope, box.kids);
      out.push(box);
      return;
    }
    if (tag === 'sc-for') {
      const list = lookup((node.getAttribute('list') || '').replace(/^\s*\{\{|\}\}\s*$/g, ''), scope) || [];
      const as = node.getAttribute('as') || 'item';
      const box = { t: 'el', tag: 'dc-for', ns: null, attrs: { style: 'display:contents' }, ev: {}, kids: [] };
      Array.prototype.forEach.call(list, (item, i) => {
        const s = Object.create(scope);
        s[as] = item; s.$index = i;
        const row = { t: 'el', tag: 'dc-row', ns: null, attrs: { style: 'display:contents' }, ev: {}, kids: [] };
        for (const c of node.childNodes) build(c, s, row.kids);
        box.kids.push(row);
      });
      out.push(box);
      return;
    }

    const v = { t: 'el', tag, ns: node.namespaceURI, attrs: {}, ev: {}, kids: [] };
    for (const a of node.attributes) {
      const name = a.name;
      if (name.indexOf('hint-') === 0) continue;
      const raw = a.value;
      if (name.length > 2 && name.indexOf('on') === 0) {
        const m = raw.match(ONE_HOLE);
        if (m) {
          const fn = lookup(m[1], scope);
          if (typeof fn === 'function') v.ev[name.slice(2)] = fn;
          continue;
        }
      }
      v.attrs[name] = raw.indexOf('{{') >= 0 ? interpolate(raw, scope) : raw;
    }
    const src = tag === 'template' ? node.content : node;
    for (const c of src.childNodes) build(c, scope, v.kids);
    out.push(v);
  }

  // ---------- patch live DOM ----------
  function create(v) {
    if (v.t === 'text') return document.createTextNode(v.v);
    const el = v.ns && v.ns !== 'http://www.w3.org/1999/xhtml'
      ? document.createElementNS(v.ns, v.tag)
      : document.createElement(v.tag);
    for (const k in v.attrs) el.setAttribute(k, v.attrs[k]);
    bindEvents(el, v.ev);
    for (const c of v.kids) el.appendChild(create(c));
    return el;
  }
  function bindEvents(el, ev) {
    const cur = el.__dcEv || (el.__dcEv = {});
    for (const name in ev) {
      if (!(name in cur)) {
        el.addEventListener(name, function (e) { const f = el.__dcEv[name]; if (f) f(e); });
      }
      cur[name] = ev[name];
    }
    for (const name in cur) if (!(name in ev)) cur[name] = null;
  }
  function same(node, v) {
    if (v.t === 'text') return node.nodeType === 3;
    return node.nodeType === 1 && node.localName === v.tag;
  }
  function patchChildren(parent, vkids) {
    let i = 0;
    for (; i < vkids.length; i++) {
      const v = vkids[i];
      const node = parent.childNodes[i];
      if (!node) { parent.appendChild(create(v)); continue; }
      if (!same(node, v)) { parent.replaceChild(create(v), node); continue; }
      if (v.t === 'text') { if (node.nodeValue !== v.v) node.nodeValue = v.v; continue; }
      patchEl(node, v);
    }
    while (parent.childNodes.length > vkids.length) parent.removeChild(parent.lastChild);
  }
  function patchEl(el, v) {
    const old = el.attributes;
    for (let k = old.length - 1; k >= 0; k--) {
      const n = old[k].name;
      if (!(n in v.attrs)) el.removeAttribute(n);
    }
    for (const k in v.attrs) {
      const val = v.attrs[k];
      if (el.getAttribute(k) !== val) el.setAttribute(k, val);
    }
    bindEvents(el, v.ev);
    patchChildren(el, v.kids);
  }

  // ---------- boot ----------
  function boot() {
    const tpl = document.getElementById('dc-template');
    const root = document.getElementById('dc-root');
    const code = document.querySelector('script[type="text/x-dc"]');
    if (!tpl || !root) return;
    let props = {};
    if (code && code.dataset.props) {
      try {
        const defs = JSON.parse(code.dataset.props);
        for (const k in defs) if (k[0] !== '$' && defs[k] && 'default' in defs[k]) props[k] = defs[k].default;
      } catch (e) { /* ignore */ }
    }
    let Comp = DCLogic;
    if (code) {
      try {
        Comp = new Function('DCLogic', code.textContent + '\n;return typeof Component !== "undefined" ? Component : DCLogic;')(DCLogic);
      } catch (e) { console.error('Page script failed', e); }
    }
    const inst = new Comp(props);
    const render = () => {
      let vals = {};
      try { vals = inst.renderVals() || {}; } catch (e) { console.error(e); }
      const out = [];
      for (const c of tpl.content.childNodes) build(c, vals, out);
      patchChildren(root, out);
    };
    inst.__render = render;
    render();
    root.removeAttribute('aria-busy');
    if (typeof inst.componentDidMount === 'function') inst.componentDidMount();
    window.addEventListener('pagehide', () => {
      if (typeof inst.componentWillUnmount === 'function') inst.componentWillUnmount();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

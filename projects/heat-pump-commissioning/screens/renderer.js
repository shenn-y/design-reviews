(() => {
  'use strict';

  const root = document.getElementById('board');
  const viewport = document.getElementById('viewport');
  const scene = document.getElementById('scene');
  const flowFooter = document.getElementById('flow-footer');
  const backgroundLayers = document.getElementById('background-layers');
  const topLayers = document.getElementById('top-layers');
  const bottomLayers = document.getElementById('bottom-layers');
  const modalLayers = document.getElementById('modal-layers');
  const mobile = window.heatMobile;
  const input = window.boards || {};
  const boards = new Map((Array.isArray(input) ? input : Object.values(input)).map(board => [board.id, board]));
  const px = n => typeof n === 'number' ? n + 'px' : n;
  const fontStack = '-apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "PingFang SC", sans-serif';
  let active;
  let backdrop;
  let scale = 1;

  function styleText(style, node) {
    if (node.font) style.fontFamily = JSON.stringify(node.font) + ', ' + fontStack;
    if (node.size != null) style.fontSize = px(node.size);
    if (node.weight != null) style.fontWeight = node.weight;
    if (node.color) style.color = node.color;
    if (node.letterSpacing != null) style.letterSpacing = px(node.letterSpacing);
    if (node.fontStyle) style.fontStyle = node.fontStyle;
    if (node.decoration) style.textDecoration = node.decoration;
    if (node.textCase) style.textTransform = ({UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize'})[node.textCase] || 'none';
  }

  function makeText(element, node) {
    element.classList.add('design-text');
    styleText(element.style, node);
    if(/^please (enter|select)$/i.test(node.text||''))element.style.color='var(--placeholder)';
    element.style.lineHeight = px(node.lineHeight) || '1.2';
    element.style.justifyContent = ({CENTER: 'center', BOTTOM: 'flex-end'})[String(node.valign || '').toUpperCase()] || 'flex-start';
    const content = document.createElement('span');
    content.className = 'text-content';
    if (/^please enter$/i.test(node.text || '')) content.classList.add('enter-placeholder');
    content.style.textAlign = String(node.align || 'left').toLowerCase();
    // Single-line labels in the source may have fractional widths. Keep their last
    // character on the same line when fallback font metrics differ by a fraction.
    const singleLine = node.h <= (parseFloat(node.lineHeight) || node.size * 1.25) * 1.16;
    if (singleLine && !node.text?.includes('\n')) content.style.whiteSpace = 'pre';
    if (Array.isArray(node.runs) && node.runs.length) {
      for (const run of node.runs) {
        const part = document.createElement('span');
        part.textContent = run.text;
        styleText(part.style, run);
        content.append(part);
      }
    } else {
      content.textContent = node.text || '';
    }
    element.append(content);
  }

  function makeVector(node) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    // A purely horizontal or vertical path can have a zero-sized ink box.
    // One logical unit gives the SVG a viewport without scaling the stroke.
    const w = Math.max(node.w, 1);
    const h = Math.max(node.h, 1);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'display:block;pointer-events:none;overflow:visible';
    const compounds = new Map();
    for (const shape of node.paths) {
      const rule = shape.rule === 'EVENODD' ? 'evenodd' : 'nonzero';
      if (!compounds.has(rule)) compounds.set(rule, []);
      compounds.get(rule).push(shape.d);
    }
    for (const [rule, segments] of compounds) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', segments.join(' '));
      path.setAttribute('fill-rule', rule);
      path.style.fill = 'var(--vector-fill, ' + (node.fill || 'none') + ')';
      if (node.stroke && node.strokeWidth) {
        path.setAttribute('stroke', node.stroke);
        path.setAttribute('stroke-width', node.strokeWidth);
        path.setAttribute('stroke-linecap', node.cap || 'round');
        path.setAttribute('stroke-linejoin', node.join || 'round');
      }
      svg.append(path);
    }
    return svg;
  }

  function makeImage(node) {
    const img = document.createElement('img');
    img.decoding = 'async';
    if (node.name?.startsWith('热泵新品')) img.fetchPriority = 'high';
    img.src = window.heatAsset(node.asset);
    img.alt = '';
    img.draggable = false;
    img.className = 'design-art';
    if (node.fit) img.style.objectFit = node.fit;
    if (!node.imageCrop) return img;
    const {mode, m, filters = {}} = node.imageCrop;
    const clip = document.createElement('div');
    clip.className = 'photo-clip';
    if (mode === 'CROP' && m?.[0]?.[0] > 0 && m?.[1]?.[1] > 0) {
      const [[sx, , tx], [, sy, ty]] = m;
      Object.assign(img.style, {
        inset: 'auto', left: -100 * tx / sx + '%', top: -100 * ty / sy + '%',
        width: 100 / sx + '%', height: 100 / sy + '%', objectFit: 'fill'
      });
    } else {
      img.style.objectFit = 'cover';
    }
    const adjustments = [];
    if (filters.exposure) adjustments.push('brightness(' + 2 ** filters.exposure + ')');
    if (filters.contrast) adjustments.push('contrast(' + (1 + filters.contrast) + ')');
    if (filters.saturation) adjustments.push('saturate(' + (1 + filters.saturation) + ')');
    if (filters.hue) adjustments.push('hue-rotate(' + Math.round(180 * filters.hue) + 'deg)');
    img.style.filter = adjustments.join(' ');
    clip.append(img);
    return clip;
  }

  function makeNode(node, decorationOnly = false) {
    const el = document.createElement('div');
    el.className = 'design-node';
    if (!decorationOnly) {
      el.dataset.node = node.id;
      el.dataset.name = node.name || '';
      el.dataset.type = node.t;
    }
    const css = el.style;
    Object.assign(css, {left: px(node.x || 0), top: px(node.y || 0), width: px(node.w), height: px(node.h)});
    const vector = node.t === 'VECTOR' && (node.asset || node.paths?.length);
    const compound = node.t === 'BOOLEAN_OPERATION';
    if (compound && node.fill) css.setProperty('--vector-fill', node.fill);
    if (!compound && !vector && node.fill && node.t !== 'TEXT') css.background = node.fill;
    if (node.t === 'ELLIPSE') css.borderRadius = '50%';
    if (node.radius) css.borderRadius = Array.isArray(node.radius) ? node.radius.map(px).join(' ') : px(node.radius);
    if (node.clip) css.overflow = 'hidden';
    // A Pixso mask group exports its rounded mask as the first sibling.
    const maskShape = node.name === '蒙版' && node.children?.[0];
    if (maskShape?.t === 'RECTANGLE' && node.children.length > 1 &&
        maskShape.w === node.w && maskShape.h === node.h) {
      css.overflow = 'hidden';
      css.borderRadius = px(maskShape.radius || 0);
    }
    if (node.opacity != null && node.opacity !== 1) css.opacity = node.opacity;
    if (!vector && node.stroke && node.strokeWidth) {
      css.outline = px(node.strokeWidth) + ' solid ' + node.stroke;
      css.outlineOffset = px(-node.strokeWidth);
    }
    if (node.shadow) css.boxShadow = node.shadow;
    if (node.transform || node.rotation) {
      css.transformOrigin = '0 0';
      css.transform = node.transform || 'rotate(' + -node.rotation + 'deg)';
    }
    if (node.asset) {
      el.append(makeImage(node));
    } else if (vector) {
      el.append(makeVector(node));
    }
    if (node.t === 'TEXT') makeText(el, node);
    for (const child of node.children || []) {
      if (child.visible !== false && !mobile?.isHome(child)) el.append(makeNode(child, decorationOnly));
    }
    return el;
  }

  function pin(node, board) {
    if (node.pin) return node.pin;
    if (board.name === 'Heat pump Installation' &&
        (node.name === 'bg' || node.name.startsWith('白色点阵地球'))) return 'background';
    const top = node.y || 0;
    const endGap = board.h - top - node.h;
    if (/^(top|导航栏|状态栏)$/i.test(node.name) && top <= 12 && node.h <= 128) return 'top';
    if (node.name === 'svg 1' && board.name === 'SN填写界面' && top < 88) return 'top';
    if (node.name === '容器 3220' && node.h === 3 && top < 110) return 'top';
    if (/^(底部栏|Home Indicator)$/i.test(node.name)) return 'bottom';
    if (node.name === 'bottom' && Math.abs(endGap) <= 4) return 'bottom';
    const action = node.children?.find(child => child.name === 'Button / primary');
    if (action?.children?.some(label => /^(Next|Completed|Submit|Confirm & Submit)$/i.test(label.text))) return 'flow';
    return '';
  }

  function backing(parent, height, board, isTop) {
    if (!height) return;
    const el = document.createElement('div');
    el.className = 'chrome-backing';
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, {height: px(height), background: board.fill || '#f6f8fa'});
    el.style[isTop ? 'top' : 'bottom'] = '0';
    for (const node of board.children || []) {
      if (node.visible === false || !/^(bg\d*|白色点阵地球.*|background)$/i.test(node.name)) continue;
      const item = makeNode(node, true);
      if (!isTop) item.style.top = px(node.y - board.h + height);
      el.append(item);
    }
    parent.prepend(el);
  }

  function resize() {
    if (!active) return;
    const frame = mobile ? root.parentElement : document.documentElement;
    scale = frame.clientWidth / active.w;
    if (!(scale > 0)) return;
    // CSS zoom keeps text and vector paths sharp at the browser's output scale.
    root.style.zoom = scale;
    root.style.width = px(active.w);
    root.style.height = px(frame.clientHeight / scale);
  }

  // Pixso shows the same check sheet at several scroll positions. The two tall
  // frames contain its complete content, including the result under the diagram.
  const checkPreviews = new Map([
    ['26805:121', ''], ['26805:1121', ''], ['26805:1483', 'Pass'],
    ['26805:491', 'Pass'], ['26805:708', 'Issue found'],
    ...Array.from(window.recordViews.checkTemplates.keys(),id=>[id,''])
  ]);

  function checkBoard(id, result, item) {
    const opening = boards.get('26805:121');
    const panel = opening.children.at(-1);
    const full = boards.get(result === 'Issue found' ? '26805:708' : '26805:491');
    const copy = window.checklistContent[item];
    const fields = {
      'Outdoor unit clearances': copy.title,
      'Check front, rear, side and overhead clearances against the manual.': copy.checks,
      'Show the unit and surroundings. Include tape readings in tight spaces.': copy.evidence,
      '*Do all outdoor unit clearances meet the model requirements?': '*' + copy.question
    };
    const growth = [];
    const measure = document.createElement('div');
    Object.assign(measure.style, {position:'absolute', visibility:'hidden', whiteSpace:'pre-wrap', overflowWrap:'anywhere'});
    document.body.append(measure);
    function fill(node, origin) {
      const top = origin + node.y;
      if (Object.hasOwn(fields, node.text)) {
        const text = fields[node.text];
        const w = node.text === 'Outdoor unit clearances' ? panel.w - 72 : node.w;
        styleText(measure.style, node);
        measure.style.width = px(w);
        measure.style.lineHeight = px(node.lineHeight) || '1.2';
        measure.textContent = text;
        if (measure.offsetHeight > node.h) growth.push({edge:top + node.h, extra:measure.offsetHeight - node.h});
        const runs = node.runs && [node.runs[0], {...node.runs[1], text:copy.question}];
        return {...node, text, w, runs};
      }
      if (node.name === '01-outdoor-clearance 1') {
        if (copy.diagram) return {...node, asset:copy.diagram, imageCrop:undefined, fit:'contain'};
        return {...node, asset:undefined, imageCrop:undefined, t:'TEXT', text:'Reference image pending',
          align:'center', valign:'center', font:'Inter', size:13, weight:400, color:'#858b9b', fill:undefined};
      }
      return node.children ? {...node, children:node.children.map(child => fill(child, top))} : node;
    }
    const filled = full.children.map(node => fill(node, 0));
    measure.remove();
    const shift = y => growth.reduce((sum, g) => g.edge <= y ? sum + g.extra : sum, 0);
    function layout(node, origin) {
      const top = origin + node.y;
      return {...node, y:node.y + shift(top) - shift(origin), h:node.h + shift(top + node.h) - shift(top),
        children:node.children?.map(child => layout(child, top))};
    }
    const children = filled.map(node => node.name === 'bottom'
      ? {...node, y:panel.h - node.h} : layout(node, 0));
    return {...opening, id, checkItem:item, checkResult:result, children: [
      ...opening.children.slice(0, -1), {...panel, children, fullHeight:full.h + shift(full.h)}
    ]};
  }

  function getOverlay(board) {
    const index = board.children.findIndex(n => n.name === '矩形 298' && n.y === 0 && n.h >= board.h - 1);
    if (index >= 0) {
      return {scrim: board.children[index], panel: board.children[index + 1]};
    }
    return null;
  }

  function renderOverlay(board, overlay, scrollTop) {
    const {scrim, panel} = overlay;
    const shade = document.createElement('div');
    shade.className = 'design-dialog-scrim';
    shade.style.background = scrim?.fill || 'rgba(0,0,0,0.6)';
    const bottomSheet = Math.abs(board.h - panel.y - panel.h) < 2;
    const dialog = makeNode({...panel, children: []});
    dialog.classList.add('design-dialog', bottomSheet ? 'design-dialog-bottom' : 'design-dialog-center');
    dialog.role = 'dialog';
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', board.name);
    dialog.tabIndex = -1;
    const header = panel.children.find(n => n.name === '容器 3236' && n.y === 0);
    const footer = panel.children.find(n => ['bottom', '容器 44'].includes(n.name) && n.y + n.h >= panel.h - 1);
    const trim = mobile && bottomSheet && (footer || panel.children.some(mobile.isHome)) ? mobile.bottomTrim : 0;
    const addSlot = (slot, top) => {
      slot.classList.add('design-dialog-slot');
      slot.dataset.originX = panel.x;
      slot.dataset.originY = panel.y + top;
    };
    if (header && footer) {
      const scroll = document.createElement('div');
      scroll.className = 'design-dialog-scroll';
      const content = document.createElement('div');
      content.className = 'design-dialog-content';
      Object.assign(scroll.style, {top: px(header.h), bottom: px(footer.h - trim)});
      content.style.height = px((panel.fullHeight || panel.h) - footer.h - header.h);
      addSlot(content, header.h);
      for (const item of panel.children) {
        if (item === header || item === footer || item.visible === false) continue;
        const child = makeNode(item);
        child.style.top = px(item.y - header.h);
        content.append(child);
      }
      scroll.append(content);
      dialog.append(scroll);
      for (const frame of [header, footer]) {
        const chrome = makeNode(frame);
        addSlot(chrome, frame.y);
        if (frame === footer) Object.assign(chrome.style, {top: 'auto', bottom: '0', height: px(footer.h - trim), overflow: 'hidden'});
        dialog.append(chrome);
      }
      modalLayers.append(shade, dialog);
      scroll.scrollTop = scrollTop ?? (board.checkResult !== undefined && board.id !== '26805:121' && !window.recordViews.checkTemplates.has(board.id) ? scroll.scrollHeight : 0);
    } else {
      addSlot(dialog, 0);
      if (trim) dialog.style.height = px(panel.h - trim);
      dialog.append(...panel.children.filter(n => n.visible !== false && !mobile?.isHome(n)).map(n => makeNode(n)));
      modalLayers.append(shade, dialog);
    }
    // Pixso exports the header as a title group, or as one standalone text layer.
    const title = dialog.querySelector('[data-name="标题"] .design-text, .design-text[data-name="Tips"], .design-text[data-name="T6/S/N1"]');
    if (title) {
      title.style.fontWeight = 'var(--dialog-title-weight)';
      title.setAttribute('role', 'heading');
      title.setAttribute('aria-level', '2');
    }
  }

  function render(id, options = {}) {
    const board = checkPreviews.has(id)
      ? checkBoard(id, options.checkResult ?? (active?.id === id ? active.checkResult : checkPreviews.get(id)),
          options.checkItem ?? (active?.id === id ? active.checkItem : window.recordViews.checkTemplates.get(id) || 'Outdoor unit clearances'))
      : boards.get(id);
    if (!board || (active?.id === id && !options.force)) return;
    if(board.underlayId){
      if(active?.id!==board.underlayId && active?.id!==id)render(board.underlayId,{force:true});
      options={...options,fromApp:true};
    }
    const overlay = getOverlay(board);
    const sameOverlay = active?.id === id;
    const sheetScroll = sameOverlay ? modalLayers.querySelector('.design-dialog-scroll')?.scrollTop : undefined;
    const previousBackdrop = backdrop;
    if (overlay && options.fromApp && active && !getOverlay(active)) {
      backdrop = {id: active.id, scroll: viewport.scrollTop};
    } else if (!overlay || (!options.fromApp && !sameOverlay)) {
      backdrop = null;
    }
    active = board;
    root.dataset.board = id;
    document.body.dataset.page = id;
    root.setAttribute('aria-label', board.name || 'Installation');
    root.style.background = board.fill || '#f6f8fa';
    resize();
    for (const layer of [viewport, topLayers, bottomLayers]) layer.inert = Boolean(overlay);
    root.classList.toggle('has-modal', Boolean(overlay));
    if (overlay && backdrop) {
      modalLayers.replaceChildren();
      renderOverlay(board, overlay, sheetScroll);
      document.dispatchEvent(new CustomEvent('heat:rendered', {detail: {board, id, root, viewport, scale}}));
      return;
    }
    scene.replaceChildren();
    flowFooter.replaceChildren();
    backgroundLayers.replaceChildren();
    topLayers.replaceChildren();
    bottomLayers.replaceChildren();
    modalLayers.replaceChildren();
    Object.assign(scene.style, {width: px(board.w), height: px(board.h), minHeight:''});
    let header = 0;
    let footer = 0;
    const contentSections = [];
    for (const node of board.children) {
      if (node === overlay?.scrim) break;
      if (node.visible === false) continue;
      const location = pin(node, board);
      if (mobile && (location === 'top' || mobile.isHome(node))) continue;
      const el = makeNode(node);
      if (location === 'background') {
        backgroundLayers.append(el);
      } else if (location === 'top') {
        header = Math.max(header, node.y + node.h);
        topLayers.append(el);
      } else if (location === 'bottom') {
        const distance = Math.max(0, board.h - node.y - node.h);
        el.style.top = 'auto';
        el.style.bottom = px(distance);
        bottomLayers.append(el);
        footer = Math.max(footer, board.h - node.y);
      } else if (location === 'flow') {
        el.style.top = '0';
        flowFooter.style.setProperty('--flow-footer-height', px(board.h - node.y));
        flowFooter.append(el);
      } else {
        scene.append(el);
        if (node.h > 0 && node.name !== 'bg') contentSections.push(el);
      }
    }
    flowFooter.hidden = !flowFooter.childElementCount;
    viewport.classList.toggle('has-flow-footer', !flowFooter.hidden);
    const fixedArt = backgroundLayers.childElementCount > 0;
    root.classList.toggle('has-fixed-art', fixedArt);
    if (fixedArt) {
      root.style.setProperty('--header-height', px(header));
      root.style.setProperty('--footer-height', px(footer));
    } else {
      backing(topLayers, header, board, true);
      backing(bottomLayers, footer, board, false);
    }
    if (overlay) renderOverlay(board, overlay, sheetScroll);
    document.dispatchEvent(new CustomEvent('heat:rendered', {detail: {board, id, root, viewport, scale}}));
    if (!flowFooter.hidden) {
      // Conditional fields and check groups have now expanded or collapsed.
      const visible = contentSections.filter(el => !el.hidden && el.style.display !== 'none');
      const end = Math.max(0, ...visible.map(el => parseFloat(el.style.top) + parseFloat(el.style.height)));
      scene.style.height = px(end);
    }
    viewport.scrollTop = options.fromApp && previousBackdrop?.id === id ? previousBackdrop.scroll : options.scrollTop || 0;
  }

  function navigate(id, options = {}) {
    if (!boards.has(id)) return;
    render(id, {...options, fromApp: true});
    if (window.parent !== window) window.parent.postMessage({type: 'review:navigate', page: id}, '*');
  }

  window.heatRenderer = {root, viewport, render, navigate, makeNode, get backdrop() { return backdrop; }, get board() { return active; }, get scale() { return scale; }};
  window.renderHeatBoard = render;
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.data?.type !== 'review:render') return;
    render(event.data.page);
  });
  window.addEventListener('resize', resize);
  if (mobile) new ResizeObserver(resize).observe(root.parentElement);
  document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keyboard-focus'), true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab') document.documentElement.classList.add('keyboard-focus');
  });
  const initial = new URLSearchParams(location.search).get('page') || window.heatDesign?.initialPage;
  render(boards.has(initial) ? initial : boards.keys().next().value);
})();

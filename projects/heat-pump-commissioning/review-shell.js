(() => {
  const byId = id => document.getElementById(id);
  const design = window.heatDesign;
  const preview = byId('preview');
  const pages = design?.pages ?? [];
  if (!pages.length) {
    byId('page-title').textContent = '页面数据未加载';
    byId('description').textContent = '请确认 design-data.js 与 index.html 位于同一目录后重新打开。';
    byId('description').hidden = false;
    return;
  }

  const title = design.title || '热泵首次安装登记';
  byId('project-title').textContent = title;
  document.title = title + ' · 设计评审';
  preview.title = title + '交互预览';
  byId('review-label').textContent = design.reviewLabel || '交互预览';
  byId('flow-title').textContent = design.flowTitle || '从登记到提交';
  if (Number(design.screenWidth) > 0) {
    document.documentElement.style.setProperty('--screen-width', Number(design.screenWidth) + 'px');
  }

  function showText(id, value, container = byId(id)) {
    byId(id).textContent = value || '';
    container.hidden = !value;
  }
  showText('summary', design.summary, byId('summary-card'));

  function makeLink(label, href) {
    if (!href) return null;
    const url = new URL(href, document.baseURI);
    if (!['https:', 'http:'].includes(url.protocol) && !href.startsWith('#')) return null;
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url.href;
    if (!href.startsWith('#')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    return link;
  }
  function renderResources(page, state) {
    const entries = [];
    const source = state?.sourceUrl || page.sourceUrl || design.sourceUrl ||
      'https://pixso.cn/app/design/4-SAO2HH7BXk1LU3Pumffg?page-id=26430%3A1&item-id=' + encodeURIComponent(currentId);
    if (source) entries.push({label: 'UI 原稿 ↗', url: source});
    entries.push(...(design.resources || []));
    if (!entries.length && design.summary) entries.push({label: '项目说明', url: '#summary-card'});
    const magnify = document.createElement('a');
    magnify.href = './viewer.html?page=' + encodeURIComponent(currentId);
    magnify.target = '_blank';
    magnify.rel = 'noopener noreferrer';
    magnify.textContent = '放大预览 ↗';
    byId('resources').replaceChildren(...entries.map(entry => makeLink(entry.label, entry.url)).filter(Boolean), magnify);
  }

  const routes = new Map();
  const pathButtons = new Map();
  const path = byId('path');
  let currentPage;
  let currentState = 0;
  let currentId;

  function makeButton(label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', 'false');
    return button;
  }
  let step = 0;
  for (const page of pages) {
    routes.set(page.id, {page, state: 0});
    for (const [index, state] of (page.states || []).entries()) {
      if (state.id && state.id !== page.id) routes.set(state.id, {page, state: index});
    }
    const button = makeButton(page.title + (page.branch ? '（分支）' : ''));
    if (page.branch) {
      button.className = 'branch';
    } else {
      const number = document.createElement('b');
      number.textContent = String(++step);
      button.prepend(number);
    }
    button.addEventListener('click', () => openPage(page.id));
    pathButtons.set(page.id, button);
    path.append(button);
  }

  const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
  const demoButton=byId('demo-fill');
  let demoPage='';
  demoButton.addEventListener('click',()=>{
    preview.contentWindow?.postMessage({type:'review:demo-fill',page:currentId},targetOrigin);
  });
  function sendPage() {
    preview.contentWindow?.postMessage({type: 'review:render', page: currentId, state: currentState}, targetOrigin);
  }

  function revealActive(button) {
    if (path.scrollWidth > path.clientWidth) {
      const item = button.getBoundingClientRect();
      const bounds = path.getBoundingClientRect();
      if (item.left < bounds.left) path.scrollLeft += item.left - bounds.left;
      if (item.right > bounds.right) path.scrollLeft += item.right - bounds.right;
    } else if (path.scrollHeight > path.clientHeight) {
      const item = button.getBoundingClientRect();
      const bounds = path.getBoundingClientRect();
      if (item.top < bounds.top) path.scrollTop += item.top - bounds.top;
      if (item.bottom > bounds.bottom) path.scrollTop += item.bottom - bounds.bottom;
    }
  }

  function openPage(id, stateIndex, send = true) {
    const route = routes.get(id);
    if (!route) return;
    const page = route.page;
    const index = id === page.id && Number.isInteger(stateIndex) && page.states?.[stateIndex] ? stateIndex : route.state;
    const state = page.states?.[index];
    currentId = state?.id || page.id;
    demoButton.disabled=demoPage!==currentId;
    const changed = currentPage !== page;
    currentPage = page;
    currentState = index;

    const activeButton = pathButtons.get(page.id);
    for (const button of pathButtons.values()) button.setAttribute('aria-pressed', String(button === activeButton));
    if (changed) revealActive(activeButton);
    byId('page-title').textContent = page.title;
    showText('description', state?.description || page.description);
    showText('interaction', state?.interaction || state?.note || page.interaction, byId('interaction-card'));
    renderResources(page, state);

    const states = byId('states');
    if (changed) {
      states.replaceChildren();
      for (const [i, variant] of (page.states || []).entries()) {
        const button = makeButton(variant.label || variant.title);
        button.addEventListener('click', () => openPage(page.id, i));
        states.append(button);
      }
    }
    states.hidden = !states.childElementCount;
    Array.from(states.children).forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    if (send) sendPage();
  }

  preview.addEventListener('load', sendPage);
  window.addEventListener('message', event => {
    if (event.source !== preview.contentWindow) return;
    if (location.protocol !== 'file:' && event.origin !== location.origin) return;
    const message = event.data;
    if(message?.type==='review:demo-state'){
      demoPage=message.available?message.page:'';
      demoButton.disabled=demoPage!==currentId;
      demoButton.title=demoButton.disabled?'当前页面没有可填内容':'保留已填写内容，补全本页示例';
    }
    if (message?.type === 'review:ready') sendPage();
    if (message?.type === 'review:navigate') openPage(message.page, message.state);
    if (message?.type === 'review:state') openPage(message.page, message.state, false);
  });
  openPage(routes.has(design.initialPage) ? design.initialPage : pages[0].id, undefined, false);
  preview.src = './screens/preview.html?v=pump-position33';
})();

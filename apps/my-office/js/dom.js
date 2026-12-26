// 작은 DOM 도우미. set* 함수는 값이 달라졌을 때만 DOM에 쓴다.

export const STATUS_CLASS = {
  '완료': 'done',
  '진행 중': 'working',
  '승인 대기': 'approval',
  '연동 대기': 'blocked',
  '대기': 'waiting',
};

export function setText(node, value) {
  const text = String(value ?? '');
  if (node.textContent !== text) node.textContent = text;
}

export function setClass(node, value) {
  const name = value.trim().replace(/\s+/g, ' ');
  if (node.className !== name) node.className = name;
}

/** true면 빈 속성을 붙이고, false·null이면 속성을 지운다 */
export function setAttr(node, name, value) {
  const next = value === true ? '' : value === false || value == null ? null : String(value);
  if (node.getAttribute(name) === next) return;
  if (next === null) node.removeAttribute(name);
  else node.setAttribute(name, next);
}

export function el(tag, className = '', ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

export function button(className, ...children) {
  const node = el('button', className, ...children);
  node.type = 'button';
  return node;
}

/** root 안의 data-ref 요소를 이름으로 모은다 */
export function refs(root) {
  return Object.fromEntries([...root.querySelectorAll('[data-ref]')].map((node) => [node.dataset.ref, node]));
}

/**
 * 목록을 entries 순서에 맞춘다. 항목 객체를 키로 쓰고, 이미 있는 노드는 건드리지 않는다.
 * nodes는 호출하는 쪽이 계속 들고 있는 Map이다.
 */
export function syncList(parent, nodes, entries, create) {
  const alive = new Set(entries);
  for (const [entry, node] of nodes) {
    if (alive.has(entry)) continue;
    node.remove();
    nodes.delete(entry);
  }
  let cursor = parent.firstChild;
  for (const entry of entries) {
    const known = nodes.get(entry);
    if (known && known === cursor) {
      cursor = cursor.nextSibling;
      continue;
    }
    const node = known ?? create(entry);
    nodes.set(entry, node);
    parent.insertBefore(node, cursor);
  }
}

/**
 * 요소가 화면 가운데 오도록 이 문서만 스크롤한다.
 * 요소에게 직접 스크롤을 맡기면 iframe 바깥의 블로그까지 움직이므로 위치를 계산한다.
 */
export function scrollToCenter(node) {
  const rect = node.getBoundingClientRect();
  const top = window.scrollY + rect.top - (window.innerHeight - rect.height) / 2;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

export function pixelEmployee({ hair, shirt, accent } = {}) {
  const face = el('i', 'pixel-face', el('b', 'pixel-eyes'));
  const node = el(
    'span',
    'pixel-employee',
    el('i', 'pixel-shadow'),
    el('i', 'pixel-legs'),
    el('i', 'pixel-body'),
    el('i', 'pixel-arm left'),
    el('i', 'pixel-arm right'),
    face,
    el('i', 'pixel-hair'),
    el('i', 'pixel-headset'),
  );
  node.setAttribute('aria-hidden', 'true');
  if (hair) paintEmployee(node, { hair, shirt, accent });
  return node;
}

export function paintEmployee(node, { hair, shirt, accent }) {
  node.style.setProperty('--pixel-hair', hair);
  node.style.setProperty('--pixel-shirt', shirt);
  node.style.setProperty('--pixel-accent', accent);
}

// 사무실 지도: 방·가구·직원 DOM, 카메라, 드래그
// 방과 직원 노드는 처음 한 번만 만들고, 이후에는 바뀐 값만 쓴다.

import { STATUS_CLASS, button, el, setAttr, setClass } from '../dom.js';
import { CEO_ROOM, ENTRANCE, MEETING_ROOM, PROPS, ROOMS, TILE, WORLD_H, WORLD_W, roomOf } from './world.js';

const DRAG_THRESHOLD = 4;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function place(node, x, y, w, h) {
  node.style.left = `${x * TILE}px`;
  node.style.top = `${y * TILE}px`;
  if (w !== undefined) node.style.width = `${w * TILE}px`;
  if (h !== undefined) node.style.height = `${h * TILE}px`;
  return node;
}

function createRoom(room, hasStatus) {
  const head = el('span', 'rm-head', el('b', '', `${room.icon} ${room.name}`));
  const dot = hasStatus ? el('i', 'rm-dot') : null;
  if (dot) head.append(dot);
  const node = el('div', `rm rm-${room.kind}`, head, el('span', 'rm-code', room.short));
  for (const door of room.doors) {
    node.append(place(el('span', 'rm-door'), door.x - room.x, door.y - room.y));
  }
  return { room, dot, node: place(node, room.x, room.y, room.w, room.h) };
}

function createProp(prop) {
  const node = el('div', `pr pr-${prop.kind}`);
  if (prop.kind === 'desk') node.append(el('i', 'pr-monitor'));
  if (prop.label) node.append(el('span', '', prop.label));
  return place(node, prop.x, prop.y, prop.w, prop.h);
}

function createAgent(agent) {
  const bubble = el('span', 'ag-bubble');
  const fill = el('i');
  const bar = el('span', 'ag-bar', fill);
  const body = el(
    'span',
    'ag-body',
    el('i', 'p-shadow'),
    el('i', 'p-leg l'),
    el('i', 'p-leg r'),
    el('i', 'p-torso'),
    el('i', 'p-arm l'),
    el('i', 'p-arm r'),
    el('i', 'p-head', el('b', 'p-eye l'), el('b', 'p-eye r')),
    el('i', 'p-hair'),
  );
  const tag = el('span', 'ag-tag', agent.name);
  if (agent.rank === 'lead') tag.append(el('em', '', '팀장'));
  if (agent.rank === 'ceo') tag.append(el('em', '', '대표'));

  const node = el('div', 'ag offstage', bubble, bar, body, tag);
  node.dataset.id = agent.id;
  node.style.setProperty('--hair', agent.hair);
  node.style.setProperty('--shirt', agent.shirt);
  node.style.setProperty('--accent', agent.accent);
  node.style.setProperty('--skin', agent.skin);
  return { node, bubble, bar, fill, text: null };
}

/** 지금 주목할 방 — 지시로 지목된 방 > 회의실 > 대표실 > 작업 중인 부서 */
function findHotRoom(snap) {
  if (snap.spotlight) return snap.spotlight;
  if (snap.meetingTitle) return MEETING_ROOM.id;
  if (snap.phaseIndex >= 11) return CEO_ROOM.id;
  const working = Object.entries(snap.deptStatus).find(([, status]) => status === '진행 중');
  return working?.[0] ?? null;
}

/** 카메라가 비출 지점. 출근할 때는 입구를 비춘다 */
function findFocus(hotRoom, phaseIndex) {
  if (hotRoom) {
    const room = roomOf(hotRoom);
    return { x: (room.x + room.w / 2) * TILE, y: (room.y + room.h / 2) * TILE };
  }
  if (phaseIndex <= 1) return { x: ENTRANCE.x * TILE, y: (ENTRANCE.y - 6) * TILE };
  return null;
}

export function createOfficeWorld({ engine, viewport, onSelect }) {
  const rooms = ROOMS.map((room) => createRoom(room, room.id in engine.deptStatus));
  const agents = new Map(engine.agents.map((agent) => [agent.id, createAgent(agent)]));
  const entrance = place(el('div', 'entrance-mat', 'ENTRANCE'), 34, 55, 5, 2);

  const stage = el(
    'div',
    'world-stage',
    el('div', 'world-floor'),
    ...rooms.map((item) => item.node),
    ...PROPS.map(createProp),
    entrance,
    ...[...agents.values()].map((item) => item.node),
  );
  stage.style.width = `${WORLD_W}px`;
  stage.style.height = `${WORLD_H}px`;

  const fitButton = button('on', '🗺️ 전체 보기');
  const closeButton = button('', '🔍 가까이');
  const hud = el('div', 'world-hud', fitButton, closeButton);
  viewport.append(stage, hud, el('div', 'world-hint', '드래그로 둘러보기 · 직원 클릭하면 프로필'));

  const cam = { x: WORLD_W / 2, y: WORLD_H / 2, scale: 0.5 };
  let target = { ...cam };
  let size = { width: 0, height: 0 };
  let zoom = 'fit';
  let follow = true;
  let hotRoom = null;
  let phaseIndex = 0;
  let selectedId = null;
  let aimedAt = '';
  let drag = { on: false, moved: false, startX: 0, startY: 0, px: 0, py: 0, agentId: null, origin: target };

  /** 조건이 바뀌었을 때만 카메라 목표를 다시 잡는다. 그래야 드래그한 위치가 유지된다 */
  function aim() {
    if (!size.width || !size.height) return;
    const key = [zoom, follow, hotRoom, phaseIndex, size.width, size.height].join('|');
    if (key === aimedAt) return;
    aimedAt = key;

    const fit = Math.min(size.width / WORLD_W, size.height / WORLD_H);
    if (zoom === 'fit') {
      target = { x: WORLD_W / 2, y: WORLD_H / 2, scale: fit };
      return;
    }
    const scale = Math.max(fit * 1.9, 0.95);
    const focus = follow ? findFocus(hotRoom, phaseIndex) : null;
    target = focus ? { ...focus, scale } : { ...target, scale };
  }

  function setZoom(value) {
    zoom = value;
    setClass(fitButton, zoom === 'fit' ? 'on' : '');
    setClass(closeButton, zoom === 'close' ? 'on' : '');
    viewport.classList.toggle('is-fit', zoom === 'fit');
    aim();
  }

  function update(snap, ui) {
    follow = ui.follow;
    selectedId = ui.selectedId;
    hotRoom = findHotRoom(snap);
    phaseIndex = snap.phaseIndex;

    for (const { room, dot, node } of rooms) {
      const status = snap.deptStatus[room.id];
      const statusClass = status ? STATUS_CLASS[status] : '';
      setClass(node, `rm rm-${room.kind} ${statusClass} ${hotRoom === room.id ? 'hot' : ''}`);
      if (dot) {
        setClass(dot, `rm-dot ${statusClass}`);
        setAttr(dot, 'title', status);
      }
    }
    aim();
  }

  function paintAgent(agent, view) {
    const { node, bubble, bar, fill } = view;
    node.style.transform = `translate3d(${(agent.x + 0.5 + agent.jitter) * TILE}px, ${(agent.y + 0.9) * TILE}px, 0)`;
    node.style.zIndex = String(200 + Math.round(agent.y));

    const cls =
      `ag f-${agent.facing} a-${agent.anim} r-${agent.rank}` +
      (agent.id === selectedId ? ' selected' : '') +
      (agent.status === '출근 전' ? ' offstage' : '');
    if (node.className !== cls) node.className = cls;

    const text = agent.speech ?? '';
    if (view.text !== text) {
      view.text = text;
      bubble.textContent = text;
      bubble.className = `ag-bubble ${agent.speechKind}${text ? ' on' : ''}`;
    }

    const show = agent.anim === 'type' ? '1' : '0';
    if (bar.style.opacity !== show) bar.style.opacity = show;
    if (show === '1') fill.style.width = `${Math.round(agent.progress * 100)}%`;
  }

  function paint() {
    if (!size.width || !size.height) return;
    cam.x += (target.x - cam.x) * 0.07;
    cam.y += (target.y - cam.y) * 0.07;
    cam.scale += (target.scale - cam.scale) * 0.08;

    const ox = size.width / 2 - cam.x * cam.scale;
    const oy = size.height / 2 - cam.y * cam.scale;
    stage.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${cam.scale})`;
    const compact = cam.scale < 0.62;
    if (stage.classList.contains('compact') !== compact) stage.classList.toggle('compact', compact);

    // 다시 출근하면 직원 객체가 새로 만들어지므로 매번 엔진에서 읽는다
    for (const agent of engine.agents) {
      const view = agents.get(agent.id);
      if (view) paintAgent(agent, view);
    }
  }

  // 포인터 캡처는 쓰지 않는다 — 캡처하면 HUD 버튼·직원 클릭이 뷰포트에 먹혀버린다
  function onPointerDown(event) {
    if (!event.isPrimary) return;
    const onHud = event.target.closest('.world-hud') !== null;
    drag = {
      on: !onHud,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      px: event.clientX,
      py: event.clientY,
      agentId: event.target.closest('.ag')?.dataset.id ?? null,
      origin: target,
    };
  }

  function onPointerMove(event) {
    if (!drag.on || !event.isPrimary) return;
    const dx = event.clientX - drag.px;
    const dy = event.clientY - drag.py;
    const far = Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY);
    if (far > DRAG_THRESHOLD) drag.moved = true;
    drag.px = event.clientX;
    drag.py = event.clientY;
    const scale = cam.scale || 1;
    target = {
      ...target,
      x: clamp(target.x - dx / scale, 0, WORLD_W),
      y: clamp(target.y - dy / scale, 0, WORLD_H),
    };
  }

  function onPointerEnd(event) {
    if (!event.isPrimary) return;
    // 터치가 페이지 스크롤로 바뀌면 그 전에 조금 끌린 만큼을 되돌린다
    if (event.type === 'pointercancel' && drag.on) target = drag.origin;
    drag.on = false;
  }

  function onClick(event) {
    if (event.target.closest('.world-hud')) return;
    // 걷는 직원은 누르는 사이 자리를 옮긴다. 그때는 처음 누른 직원을 고른다
    const id = event.target.closest('.ag')?.dataset.id ?? drag.agentId;
    if (id && !drag.moved) onSelect(id);
  }

  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerEnd);
  viewport.addEventListener('pointercancel', onPointerEnd);
  viewport.addEventListener('pointerleave', onPointerEnd);
  viewport.addEventListener('click', onClick);
  fitButton.addEventListener('click', () => setZoom('fit'));
  closeButton.addEventListener('click', () => setZoom('close'));

  new ResizeObserver(([entry]) => {
    size = { width: entry.contentRect.width, height: entry.contentRect.height };
    aim();
  }).observe(viewport);

  return { update, paint };
}

// 직원 프로필 모달, 하루 끝 브리핑 모달, 토스트

import { paintEmployee, pixelEmployee, refs, setAttr, setText } from './dom.js';
import { SECRETARY } from './game/staff.js';

function bindClose(root, onClose) {
  root.addEventListener('click', (event) => {
    if (event.target === root || event.target.closest('[data-close]')) onClose();
  });
}

export function createProfileModal({ root, onAsk, onClose }) {
  const ui = refs(root);
  const sprite = pixelEmployee();
  ui.top.prepend(sprite);
  let shownId = null;
  let returnTo = null;

  bindClose(root, onClose);
  ui.ask.addEventListener('click', () => onAsk(shownId));

  function open(agent) {
    if (shownId === null) returnTo = document.activeElement;
    shownId = agent.id;
    setAttr(ui.dialog, 'aria-label', `${agent.name} 프로필`);
    setText(ui.name, agent.name);
    setText(ui.callsign, agent.callsign ? ` · ${agent.callsign}` : '');
    setAttr(ui.callsign, 'hidden', !agent.callsign);
    setText(ui.role, agent.role);
    paintEmployee(sprite, agent);
    setAttr(root, 'hidden', false);
    root.querySelector('.window-close').focus({ preventScroll: true });
  }

  function close() {
    shownId = null;
    setAttr(root, 'hidden', true);
    returnTo?.focus({ preventScroll: true });
    returnTo = null;
  }

  /** 열려 있어야 할 직원을 받아 화면을 맞춘다. null이면 닫는다 */
  function update(agent) {
    if (!agent) {
      if (shownId !== null) close();
      return;
    }
    if (shownId !== agent.id) open(agent);
    setText(ui.status, agent.status);
    setText(ui.task, agent.taskLabel);
    setAttr(ui.progress, 'hidden', agent.anim !== 'type');
    setAttr(ui.progressBar, 'style', `width: ${Math.round(agent.progress * 100)}%`);
    setText(ui.speech, agent.speech ?? agent.thoughts[0]);
  }

  return { update };
}

export function createBriefingModal({ root, onClose }) {
  const ui = refs(root);
  setAttr(ui.dialog, 'aria-label', `${SECRETARY.callsign} 브리핑`);
  bindClose(root, onClose);

  function update(open, snap) {
    setAttr(root, 'hidden', !open);
    if (!open) return;
    setText(ui.date, `${snap.clock} · ${SECRETARY.name} ${SECRETARY.role} 최종 브리핑`);
    setText(ui.done, `완료 ${snap.stats.done}팀 — 조사·기획·QA·대본·제작·저장까지 마쳤어요`);
    setText(ui.blocked, `연동 대기 ${snap.stats.blocked}팀 — 외부 서비스 연결이 필요해요`);
  }

  return { update };
}

export function createToast(root) {
  let timer = 0;

  return function showToast(message) {
    window.clearTimeout(timer);
    root.textContent = message;
    root.classList.add('show');
    timer = window.setTimeout(() => {
      root.textContent = '';
      root.classList.remove('show');
    }, 2400);
  };
}

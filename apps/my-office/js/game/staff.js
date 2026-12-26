// 인사기록부 — 직원 + 대표 1명
// 실제 내용은 js/config.js 에서 가져옵니다.
// 이 파일은 고칠 필요 없어요. 이름·성격·색을 바꾸려면 js/config.js 를 여세요.

import { CEO_PROFILE, DEPARTMENTS, PENDING_INTEGRATIONS, STAFF_LIST } from '../config.js';

const SKIN = ['#ffdcc4', '#f7cdae', '#ffe3cf', '#eec39f'];

function skin(i) {
  return SKIN[i % SKIN.length];
}

let seq = 0;
function make(dept, rank, name, role, colors, thoughts, callsign) {
  const i = seq++;
  return {
    id: `${dept}-${rank === 'lead' ? 'lead' : `m${i}`}`,
    name,
    callsign,
    role,
    deptId: dept,
    rank,
    hair: colors?.[0],
    shirt: colors?.[1],
    accent: colors?.[2],
    skin: skin(i),
    thoughts,
  };
}

export const CEO = {
  id: 'ceo',
  name: CEO_PROFILE.name,
  callsign: CEO_PROFILE.callsign,
  role: CEO_PROFILE.role,
  deptId: 'ceo',
  rank: 'ceo',
  hair: CEO_PROFILE.hair,
  shirt: CEO_PROFILE.shirt,
  accent: CEO_PROFILE.accent,
  skin: CEO_PROFILE.skin,
  thoughts: [...CEO_PROFILE.thoughts],
};

export const STAFF = STAFF_LIST.map((s) =>
  make(s.dept, s.rank, s.name, s.role, s.colors, s.thoughts, s.callsign),
);

export const DEPT_LEAD = Object.fromEntries(
  STAFF.filter((s) => s.rank === 'lead').map((s) => [s.deptId, s]),
);

/** 부서별 오늘 업무 · 한줄보고 */
export const DEPT_BRIEF = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.id, { task: d.task, report: d.report }]),
);

/** 아직 외부 연동이 안 붙은 부서 → 화면에 "연동 대기"로 표시 */
export const BLOCK_NEED = PENDING_INTEGRATIONS;

/** 비서실장 — 로그와 지시창에서 대표에게 답하는 사람 */
export const SECRETARY = {
  name: DEPT_LEAD.secretary?.name ?? '',
  role: DEPT_LEAD.secretary?.role ?? '',
  callsign: DEPT_LEAD.secretary?.callsign ?? DEPT_LEAD.secretary?.name ?? '',
};

/** 이름 뒤에 받침에 맞는 주격 조사(이/가)를 붙인다 */
export function withSubject(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
  return `${name}${hasFinal ? '이' : '가'}`;
}

/** 승인 회의 참석자 이름 (기획 1·2팀장, 비서실장) */
export const APPROVER_NAMES = ['strategy1', 'strategy2', 'secretary']
  .map((id) => DEPT_LEAD[id]?.name ?? '')
  .join('·');

const DEPT_IDS = [
  'research', 'brand', 'strategy1', 'qa', 'strategy2', 'reels',
  'carousel', 'partner', 'finance', 'review', 'ops', 'secretary',
];
const PENDING_IDS = ['brand', 'partner', 'finance'];

/** 설정에서 고쳐야 할 점을 글로 돌려준다. 문제가 없으면 빈 배열이다. */
export function validateConfig() {
  const errors = [];
  const ids = DEPARTMENTS.map((d) => d.id);

  if (ids.length !== DEPT_IDS.length) {
    errors.push(`부서(DEPARTMENTS)는 ${DEPT_IDS.length}개여야 하는데 지금 ${ids.length}개예요.`);
  }
  for (const id of DEPT_IDS) {
    const count = ids.filter((item) => item === id).length;
    if (count === 0) errors.push(`부서 id "${id}"가 없어요. id는 바꾸지 말고 name만 바꿔주세요.`);
    if (count > 1) errors.push(`부서 id "${id}"가 ${count}번 나와요. 한 번만 있어야 해요.`);
  }
  for (const id of new Set(ids)) {
    if (!DEPT_IDS.includes(id)) errors.push(`부서 id "${id}"는 쓸 수 없어요. 원래 id로 되돌려주세요.`);
  }

  for (const id of DEPT_IDS) {
    const leads = STAFF_LIST.filter((s) => s.dept === id && s.rank === 'lead').length;
    if (leads !== 1) errors.push(`"${id}" 부서의 팀장(rank: 'lead')은 1명이어야 하는데 지금 ${leads}명이에요.`);
  }
  for (const s of STAFF_LIST) {
    if (!DEPT_IDS.includes(s.dept)) errors.push(`직원 "${s.name}"의 부서 "${s.dept}"가 없는 부서예요.`);
    if (s.colors?.length !== 3) errors.push(`직원 "${s.name}"의 colors에는 색이 3개 있어야 해요.`);
    if (!s.thoughts?.length) errors.push(`직원 "${s.name}"의 thoughts에는 혼잣말이 1개 이상 있어야 해요.`);
  }

  for (const id of Object.keys(PENDING_INTEGRATIONS)) {
    if (!PENDING_IDS.includes(id)) {
      errors.push(`PENDING_INTEGRATIONS에는 ${PENDING_IDS.join(', ')}만 쓸 수 있어요. "${id}"를 지워주세요.`);
    }
  }
  return errors;
}

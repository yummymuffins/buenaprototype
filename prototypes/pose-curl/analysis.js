// ─────────────────────────────────────────────────────────────────────────────
// PORTABLE POSE ANALYSIS — UI-agnostic, no DOM, no MediaPipe imports.
// Operates on normalized 33-point MediaPipe/BlazePose landmarks (+ optional 3D
// worldLandmarks). Ports into the RN app (vision-camera + MLKit, same indices).
//
// ARCHITECTURE (scalable): exercises are DECLARATIVE CONFIGS, not classes.
//   • RULES    — a registry of reusable, parameterized form checks.
//   • GLOBAL_RULES — rules applied to EVERY exercise (edit once, improves all).
//   • Engine   — one generic engine that reads a config: picks joints, counts
//                reps (RepTracker), evaluates rules (view-aware), draws segments.
//   • EXERCISES— the config objects (curl, squat, …). Add one = add a config.
// See "ADD AN EXERCISE" at the bottom.
// ─────────────────────────────────────────────────────────────────────────────

export const LM = {
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13, R_ELBOW: 14,
  L_WRIST: 15, R_WRIST: 16,
  L_HIP: 23, R_HIP: 24,
  L_KNEE: 25, R_KNEE: 26,
  L_ANKLE: 27, R_ANKLE: 28,
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const acosDeg = (cos) => (Math.acos(clamp(cos, -1, 1)) * 180) / Math.PI;
const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const VIS = 0.5;
const vis = (lms, i) => lms[i]?.visibility ?? 0;

export const POSE_CONNECTIONS = [
  [LM.L_SHOULDER, LM.R_SHOULDER],
  [LM.L_SHOULDER, LM.L_ELBOW], [LM.L_ELBOW, LM.L_WRIST],
  [LM.R_SHOULDER, LM.R_ELBOW], [LM.R_ELBOW, LM.R_WRIST],
  [LM.L_SHOULDER, LM.L_HIP], [LM.R_SHOULDER, LM.R_HIP],
  [LM.L_HIP, LM.R_HIP],
  [LM.L_HIP, LM.L_KNEE], [LM.L_KNEE, LM.L_ANKLE],
  [LM.R_HIP, LM.R_KNEE], [LM.R_KNEE, LM.R_ANKLE],
];

// ─── Geometry helpers (pure, reusable by rules) ──────────────────────────────
export function angleDeg(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const m1 = Math.hypot(v1.x, v1.y), m2 = Math.hypot(v2.x, v2.y);
  if (m1 === 0 || m2 === 0) return 180;
  return acosDeg((v1.x * v2.x + v1.y * v2.y) / (m1 * m2));
}
export function segmentFromVerticalDeg(a, b) { // 0 = b straight below a
  const v = { x: b.x - a.x, y: b.y - a.y };
  const m = Math.hypot(v.x, v.y);
  return m === 0 ? 0 : acosDeg(v.y / m);
}
export function torsoLeanDeg(lms) {
  const sh = mid(lms[LM.L_SHOULDER], lms[LM.R_SHOULDER]);
  const hip = mid(lms[LM.L_HIP], lms[LM.R_HIP]);
  const v = { x: sh.x - hip.x, y: sh.y - hip.y };
  const m = Math.hypot(v.x, v.y);
  return m === 0 ? 0 : acosDeg(-v.y / m);
}
export function sagittalLeanDeg(world) {
  const m = (a, b, k) => (world[a][k] + world[b][k]) / 2;
  const dy = Math.abs(m(LM.L_SHOULDER, LM.R_SHOULDER, 'y') - m(LM.L_HIP, LM.R_HIP, 'y'));
  const dz = Math.abs(m(LM.L_SHOULDER, LM.R_SHOULDER, 'z') - m(LM.L_HIP, LM.R_HIP, 'z'));
  return (Math.atan2(dz, dy) * 180) / Math.PI;
}
export function kneesCavingOk(lms, factor = 0.6) {
  const kneeGap = Math.abs(lms[LM.L_KNEE].x - lms[LM.R_KNEE].x);
  const ankleGap = Math.abs(lms[LM.L_ANKLE].x - lms[LM.R_ANKLE].x);
  if (ankleGap < 1e-4) return true;
  return kneeGap > ankleGap * factor;
}
export function avgVisibility(lms, idxs) {
  let s = 0; for (const i of idxs) s += lms[i]?.visibility ?? 0; return s / idxs.length;
}

// ─── Camera view detection (front / diagonal / side) from 3D shoulder/hip line ─
export function detectView(world, lms) {
  if (!world) return { view: 'front', facing: null, angle: 0 };
  const az = ([a, b]) => Math.atan2(Math.abs(world[b].z - world[a].z), Math.abs(world[b].x - world[a].x));
  const angle = ((az([LM.L_SHOULDER, LM.R_SHOULDER]) + az([LM.L_HIP, LM.R_HIP])) / 2) * 180 / Math.PI;
  const view = angle < 30 ? 'front' : angle < 60 ? 'diagonal' : 'side';
  let facing = null;
  if (view !== 'front') {
    const l = avgVisibility(lms, [LM.L_SHOULDER, LM.L_HIP, LM.L_KNEE]);
    const r = avgVisibility(lms, [LM.R_SHOULDER, LM.R_HIP, LM.R_KNEE]);
    facing = r >= l ? 'right' : 'left';
  }
  return { view, facing, angle: Math.round(angle) };
}

// ─── Rep counter (shared by every exercise) ──────────────────────────────────
export class RepTracker {
  constructor(cfg) { this.cfg = cfg; this.reset(); }
  reset() { this.reps = 0; this.phase = 'rest'; this.minAngle = 180; this.maxAngle = 0; this.formBreached = false; }
  update(angle, formOk) {
    this.minAngle = Math.min(this.minAngle, angle);
    this.maxAngle = Math.max(this.maxAngle, angle);
    if (!formOk) this.formBreached = true;
    if (this.phase === 'rest' && angle < this.cfg.flexEnter) this.phase = 'work';
    else if (this.phase === 'work' && angle > this.cfg.extendEnter) {
      this.reps += 1;
      const romOk = this.minAngle < this.cfg.flexTarget;
      let score = 100;
      if (this.formBreached) score -= 35;
      if (!romOk) score -= 30;
      const rep = { n: this.reps, peak: Math.round(this.minAngle), formOk: !this.formBreached, romOk, score: Math.max(0, score) };
      this.phase = 'rest'; this.minAngle = 180; this.maxAngle = 0; this.formBreached = false;
      return rep;
    }
    return null;
  }
}

// ─── RULES: reusable, parameterized form checks ──────────────────────────────
// Each rule is (ctx, params) → { ok, msg }. ctx = { lms, world, view, facing,
// side, chain, angle, sideAngles }. Improve a rule here → every exercise that
// uses it improves.
export const RULES = {
  // The tracked chain's landmarks are visible enough to trust.
  chainVisible: (ctx, p) => ({ ok: ctx.chain.every((pt) => (pt?.visibility ?? 1) >= (p.limit ?? VIS)), msg: p.msg }),
  // A segment of the chain stays near-vertical (e.g. curl: elbow tucked under shoulder).
  segmentSteady: (ctx, p) => ({ ok: segmentFromVerticalDeg(ctx.chain[p.seg[0]], ctx.chain[p.seg[1]]) < p.limit, msg: p.msg }),
  // Left/right joint angles are similar (needs both sides visible).
  symmetry: (ctx, p) => {
    const { left, right } = ctx.sideAngles || {};
    if (left == null || right == null) return { ok: true, msg: p.msg };
    return { ok: Math.abs(left - right) < p.limit, msg: p.msg };
  },
  // Torso lean measured in the 2D image (meaningful in a SIDE view).
  torsoLean2D: (ctx, p) => ({ ok: torsoLeanDeg(ctx.lms) < p.limit, msg: p.msg }),
  // Forward lean estimated from 3D world landmarks (for FRONT/DIAGONAL views).
  sagittalLean3D: (ctx, p) => ({ ok: !ctx.world || sagittalLeanDeg(ctx.world) < p.limit, msg: p.msg }),
  // Hips stay centered under the shoulders (front view).
  lateralShift: (ctx, p) => {
    const sh = mid(ctx.lms[LM.L_SHOULDER], ctx.lms[LM.R_SHOULDER]);
    const hip = mid(ctx.lms[LM.L_HIP], ctx.lms[LM.R_HIP]);
    return { ok: Math.abs(hip.x - sh.x) < p.limit, msg: p.msg };
  },
  // Knees don't collapse inward (front view; needs ankles).
  kneeValgus: (ctx, p) => {
    const anklesVisible = vis(ctx.lms, LM.L_ANKLE) > VIS && vis(ctx.lms, LM.R_ANKLE) > VIS;
    return { ok: !anklesVisible || kneesCavingOk(ctx.lms), msg: p.msg };
  },
  // Knee doesn't travel too far past the toe (side view; needs the facing ankle).
  kneeOverToe: (ctx, p) => {
    const kI = ctx.facing === 'left' ? LM.L_KNEE : LM.R_KNEE;
    const aI = ctx.facing === 'left' ? LM.L_ANKLE : LM.R_ANKLE;
    if (vis(ctx.lms, kI) <= VIS || vis(ctx.lms, aI) <= VIS) return { ok: true, msg: p.msg };
    const knee = ctx.lms[kI], ankle = ctx.lms[aI];
    const shin = Math.hypot(knee.x - ankle.x, knee.y - ankle.y);
    return { ok: shin < 1e-4 || Math.abs(knee.x - ankle.x) < shin * p.limit, msg: p.msg };
  },
  // A 3-joint chain stays near-straight (e.g. push-up body line: shoulder-hip-knee).
  jointStraight: (ctx, p) => ({ ok: angleDeg(ctx.lms[p.joints[0]], ctx.lms[p.joints[1]], ctx.lms[p.joints[2]]) > p.min, msg: p.msg }),
  // Two landmarks stay at a similar height (e.g. fly: both arms level).
  levelY: (ctx, p) => ({ ok: Math.abs(ctx.lms[p.a].y - ctx.lms[p.b].y) < p.limit, msg: p.msg }),
};

// Applied to EVERY exercise, before its own rules. Edit here to affect all.
export const GLOBAL_RULES = [
  { rule: 'chainVisible', params: { limit: VIS, msg: 'Step into frame so I can see you' } },
];

// Evaluate global + exercise rules for the current view; first failure wins.
function evalRules(def, ctx) {
  for (const r of [...GLOBAL_RULES, ...def.rules]) {
    if (r.views && !r.views.includes(ctx.view)) continue;
    const res = RULES[r.rule](ctx, r.params);
    if (!res.ok) return { ok: false, msg: res.msg };
  }
  return { ok: true, msg: 'Good form' };
}

// ─── Generic engine: drives ANY exercise config ──────────────────────────────
export class Engine {
  constructor(def) {
    this.def = def;
    if (def.mode === 'bilateral') { this.left = new RepTracker(def.rep); this.right = new RepTracker(def.rep); this.engaged = { left: false, right: false }; }
    else { this.t = new RepTracker(def.rep); }
    this.view = {};
  }
  reset() {
    if (this.def.mode === 'bilateral') { this.left.reset(); this.right.reset(); this.engaged = { left: false, right: false }; }
    else this.t.reset();
  }
  _angle(lms, side) {
    const idx = this.def.sides[side];
    if (avgVisibility(lms, idx) < VIS) return null;
    const c = idx.map((i) => lms[i]);
    return angleDeg(c[0], c[1], c[2]);
  }
  update(lms, world, viewInfo) {
    const def = this.def;
    const view = viewInfo?.view || 'front';
    const facing = viewInfo?.facing || null;
    const segments = [], newReps = [];
    const sideAngles = { left: this._angle(lms, 'left'), right: this._angle(lms, 'right') };
    const range = [def.rep.flexEnter - 20, def.rep.extendEnter + 15];

    if (def.mode === 'bilateral') {
      let badMsg = null, active = [];
      for (const side of ['left', 'right']) {
        const idx = def.sides[side];
        if (avgVisibility(lms, idx) < VIS) continue;
        const chain = idx.map((i) => lms[i]);
        const angle = sideAngles[side];
        const form = evalRules(def, { lms, world, view, facing, side, chain, angle, sideAngles });
        const rep = this[side].update(angle, form.ok);
        if (angle < def.rep.flexEnter || this[side].reps > 0) this.engaged[side] = true;
        segments.push({ points: chain, ok: form.ok });
        active.push(angle);
        if (!form.ok && !badMsg) badMsg = form.msg;
        if (rep) newReps.push({ ...rep, side });
      }
      const engaged = ['left', 'right'].filter((s) => this.engaged[s]);
      const both = engaged.length >= 2;
      const working = this.left.phase === 'work' || this.right.phase === 'work';
      this.view = {
        reps: this.left.reps + this.right.reps,
        subReps: both ? `L ${this.left.reps} · R ${this.right.reps}` : null,
        mode: engaged.length === 0 ? 'Ready' : both ? 'Both arms' : `${cap(engaged[0])} arm`,
        angle: active.length ? Math.round(Math.min(...active)) : null,
        unit: def.unit, angleRange: range,
        phase: working ? def.phase.work : def.phase.rest,
        formOk: !badMsg, formMsg: badMsg || 'Good form',
        cue: badMsg || (working ? def.cues.work : def.cues.rest),
      };
      return { segments, newReps };
    }

    // single (whole-body) mode
    const lVis = avgVisibility(lms, def.sides.left), rVis = avgVisibility(lms, def.sides.right);
    if (Math.max(lVis, rVis) < 0.4) {
      this.view = { reps: this.t.reps, subReps: null, mode: def.name, angle: null, unit: def.unit, angleRange: range, phase: 'ready', formOk: true, formMsg: '—', cue: 'Step back so your body is in frame.' };
      return { segments, newReps };
    }
    const side = rVis >= lVis ? 'right' : 'left';
    const chain = def.sides[side].map((i) => lms[i]);
    // Rep signal: a custom repAngle (e.g. fly's wrist spread) or the picked
    // side's joint angle.
    const angle = def.repAngle ? def.repAngle(lms) : sideAngles[side];
    const form = evalRules(def, { lms, world, view, facing, side, chain, angle, sideAngles });
    const rep = this.t.update(angle, form.ok);
    if (rep) newReps.push(rep);
    const draw = def.draw || def.sides;
    for (const s of ['left', 'right']) {
      const idx = draw[s];
      if (avgVisibility(lms, [idx[0], idx[1]]) < 0.4) continue;
      const pts = idx.filter((i) => vis(lms, i) > VIS || i === idx[0] || i === idx[1]).map((i) => lms[i]);
      segments.push({ points: pts, ok: form.ok });
    }
    const working = this.t.phase === 'work';
    this.view = {
      reps: this.t.reps, subReps: null, mode: def.name,
      angle: Math.round(angle), unit: def.unit, angleRange: range,
      phase: working ? def.phase.work : def.phase.rest,
      formOk: form.ok, formMsg: form.ok ? 'Good form' : form.msg,
      cue: form.ok ? (working ? def.cues.work : def.cues.rest) : form.msg,
    };
    return { segments, newReps };
  }
}

// ─── EXERCISE CONFIGS (this is the whole storage now — add one below) ─────────
export const CURL_DEF = {
  id: 'curl', name: 'Bicep curl', unit: 'Elbow', mode: 'bilateral',
  sides: { left: [LM.L_SHOULDER, LM.L_ELBOW, LM.L_WRIST], right: [LM.R_SHOULDER, LM.R_ELBOW, LM.R_WRIST] },
  rep: { flexEnter: 60, extendEnter: 150, flexTarget: 45 },
  phase: { work: 'curling', rest: 'ready / lower' },
  cues: { work: 'Nice — squeeze at the top.', rest: 'Curl up, controlled — one or both arms.' },
  rules: [
    { rule: 'segmentSteady', params: { seg: [0, 1], limit: 22, msg: 'Keep your elbow tucked — no swinging' } },
  ],
};

export const SQUAT_DEF = {
  id: 'squat', name: 'Squat', unit: 'Hip', mode: 'single',
  sides: { left: [LM.L_SHOULDER, LM.L_HIP, LM.L_KNEE], right: [LM.R_SHOULDER, LM.R_HIP, LM.R_KNEE] },
  draw: { left: [LM.L_HIP, LM.L_KNEE, LM.L_ANKLE], right: [LM.R_HIP, LM.R_KNEE, LM.R_ANKLE] },
  rep: { flexEnter: 140, extendEnter: 165, flexTarget: 125 },
  phase: { work: 'squatting', rest: 'stand / ready' },
  cues: { work: 'Good depth — drive up.', rest: 'Sit back and down.' },
  rules: [
    // Front / diagonal view checks
    { rule: 'sagittalLean3D', params: { limit: 45, msg: 'Leaning too far forward — chest up, sit back' }, views: ['front', 'diagonal'] },
    { rule: 'torsoLean2D', params: { limit: 35, msg: 'Chest up — don’t lean forward' }, views: ['front', 'diagonal'] },
    { rule: 'symmetry', params: { limit: 25, msg: 'Keep both legs even — squat straight down' }, views: ['front', 'diagonal'] },
    { rule: 'lateralShift', params: { limit: 0.09, msg: 'Keep your weight centered — no leaning to the side' }, views: ['front', 'diagonal'] },
    { rule: 'kneeValgus', params: { msg: 'Knees caving in — push them out' }, views: ['front', 'diagonal'] },
    // Side view checks (sagittal plane visible directly in 2D)
    { rule: 'torsoLean2D', params: { limit: 55, msg: 'Leaning too far forward — chest up, sit back' }, views: ['side'] },
    { rule: 'kneeOverToe', params: { limit: 0.6, msg: 'Knees drifting past your toes — sit back into your heels' }, views: ['side'] },
  ],
};

// Push-up: elbow-angle reps + a straight-body-line form check. (Best from the side.)
export const PUSHUP_DEF = {
  id: 'pushup', name: 'Push-up', unit: 'Elbow', mode: 'single',
  sides: { left: [LM.L_SHOULDER, LM.L_ELBOW, LM.L_WRIST], right: [LM.R_SHOULDER, LM.R_ELBOW, LM.R_WRIST] },
  rep: { flexEnter: 100, extendEnter: 155, flexTarget: 100 },
  phase: { work: 'lowering', rest: 'press up / ready' },
  cues: { work: 'Lower with control.', rest: 'Press all the way up.' },
  rules: [
    { rule: 'jointStraight', params: { joints: [LM.L_SHOULDER, LM.L_HIP, LM.L_KNEE], min: 155, msg: 'Keep a straight line — don’t let your hips sag' } },
  ],
};

// Dumbbell fly: custom rep signal = how far apart the wrists are (open ↔ together).
export const FLY_DEF = {
  id: 'fly', name: 'Dumbbell fly', unit: 'Arms', mode: 'single',
  sides: { left: [LM.L_SHOULDER, LM.L_ELBOW, LM.L_WRIST], right: [LM.R_SHOULDER, LM.R_ELBOW, LM.R_WRIST] },
  repAngle: (lms) => Math.abs(lms[LM.L_WRIST].x - lms[LM.R_WRIST].x) * 200,
  rep: { flexEnter: 60, extendEnter: 120, flexTarget: 65 },
  phase: { work: 'squeezing in', rest: 'open wide / ready' },
  cues: { work: 'Squeeze your chest together.', rest: 'Open wide with a soft elbow bend.' },
  rules: [
    { rule: 'levelY', params: { a: LM.L_ELBOW, b: LM.R_ELBOW, limit: 0.15, msg: 'Keep both arms level' } },
  ],
};

// Chair stand (sit-to-stand): hip-angle reps like a squat, leaning is expected.
export const CHAIRSTAND_DEF = {
  id: 'chairstand', name: 'Chair stand', unit: 'Hip', mode: 'single',
  sides: { left: [LM.L_SHOULDER, LM.L_HIP, LM.L_KNEE], right: [LM.R_SHOULDER, LM.R_HIP, LM.R_KNEE] },
  draw: { left: [LM.L_HIP, LM.L_KNEE, LM.L_ANKLE], right: [LM.R_HIP, LM.R_KNEE, LM.R_ANKLE] },
  rep: { flexEnter: 120, extendEnter: 160, flexTarget: 115 },
  phase: { work: 'standing up', rest: 'sit / ready' },
  cues: { work: 'Drive up through your heels.', rest: 'Sit back down with control.' },
  rules: [
    { rule: 'symmetry', params: { limit: 25, msg: 'Push evenly through both legs' }, views: ['front', 'diagonal'] },
    { rule: 'sagittalLean3D', params: { limit: 55, msg: 'Try not to lean too far forward' }, views: ['front', 'diagonal'] },
  ],
};

export const EXERCISES = {
  curl: { id: 'curl', name: CURL_DEF.name, makeEngine: () => new Engine(CURL_DEF) },
  squat: { id: 'squat', name: SQUAT_DEF.name, makeEngine: () => new Engine(SQUAT_DEF) },
  pushup: { id: 'pushup', name: PUSHUP_DEF.name, makeEngine: () => new Engine(PUSHUP_DEF) },
  fly: { id: 'fly', name: FLY_DEF.name, makeEngine: () => new Engine(FLY_DEF) },
  chairstand: { id: 'chairstand', name: CHAIRSTAND_DEF.name, makeEngine: () => new Engine(CHAIRSTAND_DEF) },
};

// ─── ADD AN EXERCISE ──────────────────────────────────────────────────────────
// 1. Write a config like CURL_DEF/SQUAT_DEF:
//      - mode: 'bilateral' (per-limb, e.g. curls) or 'single' (whole body).
//      - sides: the landmark triple whose angle counts reps (per left/right).
//      - rep: { flexEnter, extendEnter, flexTarget } thresholds.
//      - rules: pick from RULES (reuse!) with params + optional `views`.
// 2. Register it in EXERCISES.  No new class needed.
// Need a new kind of form check? Add one function to RULES — then ANY exercise
// (existing or future) can use it. Add to GLOBAL_RULES to apply it to all.

/* НОКТАРИС — универсальный анимационный контроллер 1.0.
 * Не изменяет здоровье, координаты, урон, ресурсы или логику боя.
 * API: new NoctarisAnimationController(manifest, {onEvent, onStateChange})
 * request(state, {force=false}); update(deltaSeconds); getFrame(); setFacing(1|-1).
 * UMD: window.NoctarisAnimationController или module.exports.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NoctarisAnimationController = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const STATES = Object.freeze([
    'idle','run','attack','hit','block','dodge',
    'stun','stun_recover','death','dead','knockdown','getup',
    'ability_1','ability_2','ability_3'
  ]);
  const PRIORITY = Object.freeze({
    idle:0,run:1,block:3,attack:4,
    ability_1:4,ability_2:4,ability_3:4,dodge:5,
    hit:6,knockdown:7,getup:7,stun:8,stun_recover:8,death:100,dead:100
  });
  const LOOP = new Set(['idle','run','block','stun','dead']);
  const TRANSITIONS = Object.freeze({
    'idle>run':'idle_to_run','run>idle':'run_to_idle'
  });
  function check(condition, message) { if (!condition) throw new Error('[Noctaris Anim] '+message); }
  function normalizeClip(name, clip) {
    check(clip && typeof clip === 'object', 'Missing clip: '+name);
    const frames = clip.frames;
    check(Number.isInteger(frames) && frames > 0, name+': frames must be positive integer');
    const fps = clip.fps === undefined ? 8 : clip.fps;
    check(Number.isFinite(fps) && fps > 0, name+': fps must be positive');
    const events = Array.isArray(clip.events) ? clip.events.map((event, i) => {
      check(event && typeof event.type === 'string', name+': invalid event '+i);
      check(Number.isInteger(event.frame) && event.frame >= 0 && event.frame < frames,
        name+': event frame outside clip');
      return Object.freeze({ ...event });
    }) : [];
    return Object.freeze({
      ...clip, frames, fps, events,
      loop: clip.loop === undefined ? LOOP.has(name) : Boolean(clip.loop),
      hold: clip.hold === undefined ? name === 'dead' : Boolean(clip.hold),
      next: clip.next || null
    });
  }
  function NoctarisAnimationController(manifest, options) {
    options = options || {};
    check(manifest && manifest.clips && typeof manifest.clips === 'object','manifest.clips required');
    this.id = manifest.id || 'unknown';
    this.clips = {};
    for (const [name, clip] of Object.entries(manifest.clips)) this.clips[name] = normalizeClip(name, clip);
    check(this.clips.idle, 'idle clip required');
    this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : function(){};
    this.onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : function(){};
    this.facing = 1;
    this.state = 'idle';
    this.clipName = 'idle';
    this.frame = 0;
    this.elapsed = 0;
    this.ended = false;
    this.pending = null;
    this._emitFrameEvents();
  }
  NoctarisAnimationController.prototype.setFacing = function(direction) {
    check(direction === 1 || direction === -1,'facing must be 1 or -1');
    this.facing = direction;
  };
  NoctarisAnimationController.prototype._emitFrameEvents = function() {
    const clip = this.clips[this.clipName];
    for (const event of clip.events) if (event.frame === this.frame) {
      this.onEvent({ ...event, entityId:this.id, state:this.state,
        clip:this.clipName, frame:this.frame });
    }
  };
  NoctarisAnimationController.prototype._play = function(name, state) {
    check(this.clips[name], 'unknown clip '+name);
    const previous = this.state;
    this.clipName = name;
    this.state = state || name;
    this.frame = 0;
    this.elapsed = 0;
    this.ended = false;
    if (previous !== this.state) this.onStateChange({entityId:this.id, from:previous, to:this.state});
    this._emitFrameEvents();
  };
  NoctarisAnimationController.prototype.request = function(name, options) {
    options = options || {};
    check(typeof name === 'string' && this.clips[name], 'missing animation '+name);
    if (this.state === 'death' || this.state === 'dead') return false;
    if (name === this.state && !options.restart) return true;
    const forced = options.force === true || name === 'death';
    const currentPriority = PRIORITY[this.state] === undefined ? 4 : PRIORITY[this.state];
    const incomingPriority = PRIORITY[name] === undefined ? 4 : PRIORITY[name];
    // Non-looping actions remain active unless interrupted by stronger events.
    if (!forced && !this.clips[this.clipName].loop && !this.ended &&
        incomingPriority <= currentPriority) return false;
    if (!forced && this.state === 'stun' && name !== 'stun_recover') return false;
    const transition = !forced ? TRANSITIONS[this.state+'>'+name] : null;
    if (transition && this.clips[transition]) {
      this.pending = name;
      this._play(transition, name); // logical state is target; clip is transitional
    } else {
      this.pending = null;
      this._play(name);
    }
    return true;
  };
  NoctarisAnimationController.prototype._complete = function() {
    const clip = this.clips[this.clipName];
    if (this.pending) {
      const target = this.pending;
      this.pending = null;
      this._play(target);
      return;
    }
    if (clip.next && this.clips[clip.next]) { this._play(clip.next); return; }
    if (this.state === 'death' && this.clips.dead) { this._play('dead'); return; }
    if (this.state === 'stun_recover') { this._play('idle'); return; }
    if (this.state === 'knockdown' && this.clips.getup) { this._play('getup'); return; }
    if (this.state === 'getup') { this._play('idle'); return; }
    if (!clip.hold && this.state !== 'dead' && this.state !== 'stun') this._play('idle');
    else this.ended = true;
  };
  NoctarisAnimationController.prototype.update = function(dt) {
    check(Number.isFinite(dt) && dt >= 0, 'dt must be nonnegative seconds');
    // Bounded delta avoids pathological loops after a suspended browser tab.
    let remaining = Math.min(dt, 0.25);
    let steps = 0;
    while (remaining > 1e-9 && steps++ < 128) {
      const clip = this.clips[this.clipName];
      if (this.ended && !clip.loop) break;
      const frameTime = 1 / clip.fps;
      const advance = Math.min(remaining, Math.max(0,frameTime-this.elapsed));
      this.elapsed += advance;
      remaining -= advance;
      if (this.elapsed + 1e-9 < frameTime) break;
      this.elapsed = 0;
      if (this.frame + 1 < clip.frames) {
        this.frame++;
        this._emitFrameEvents();
      } else if (clip.loop) {
        this.frame = 0;
        this._emitFrameEvents();
      } else {
        this.ended = true;
        this._complete();
      }
    }
  };
  NoctarisAnimationController.prototype.getFrame = function() {
    const clip = this.clips[this.clipName];
    return {entityId:this.id, state:this.state, clip:this.clipName,
      frame:this.frame, frames:clip.frames, facing:this.facing,
      anchor:clip.anchor || null, source:clip.source || null,
      frameWidth:clip.frameWidth || null, frameHeight:clip.frameHeight || null,
      completed:this.ended};
  };
  NoctarisAnimationController.prototype.reset = function() {
    this.pending = null;
    this._play('idle');
  };
  NoctarisAnimationController.STATES = STATES;
  return NoctarisAnimationController;
});

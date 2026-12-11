// touch.js: phone and tablet controls. Left half of the screen: a floating joystick (walk; push to the rim to run).
// Right half: drag to look. Buttons: Jump and Run (toggle). Only shown on touch devices.
export function installTouch({ player, dom }) {
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!isTouch) return false;
  document.body.classList.add('touch');
  const st = player.state, t = player.touch;
  const stick = document.getElementById('stick'), knob = document.getElementById('knob');
  let move = null, look = null; const R = 56;

  const down = e => {
    for (const c of e.changedTouches) {
      if (c.target.closest('button')) continue;
      if (c.clientX < innerWidth / 2 && !move) {
        move = { id: c.identifier, x: c.clientX, y: c.clientY };
        stick.style.left = `${c.clientX}px`; stick.style.top = `${c.clientY}px`; stick.classList.add('on');
      } else if (!look) look = { id: c.identifier, x: c.clientX, y: c.clientY };
    }
    e.preventDefault();
  };
  const moveH = e => {
    for (const c of e.changedTouches) {
      if (move && c.identifier === move.id) {
        let dx = c.clientX - move.x, dy = c.clientY - move.y; const L = Math.hypot(dx, dy);
        if (L > R) { dx *= R / L; dy *= R / L; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        t.x = dx / R; t.y = -dy / R;
        t.autoRun = L > R * 1.6; // pushed far past the rim: run
        t.run = t.runToggle || t.autoRun;
      } else if (look && c.identifier === look.id) {
        st.camYaw -= (c.clientX - look.x) * 0.006;
        st.camPitch = Math.min(0.9, Math.max(-1.2, st.camPitch - (c.clientY - look.y) * 0.005));
        look.x = c.clientX; look.y = c.clientY;
      }
    }
    e.preventDefault();
  };
  const up = e => {
    for (const c of e.changedTouches) {
      if (move && c.identifier === move.id) { move = null; t.x = t.y = 0; t.autoRun = false; t.run = !!t.runToggle; knob.style.transform = ''; stick.classList.remove('on'); }
      if (look && c.identifier === look.id) look = null;
    }
  };
  dom.addEventListener('touchstart', down, { passive: false });
  addEventListener('touchmove', moveH, { passive: false });
  addEventListener('touchend', up); addEventListener('touchcancel', up);

  const jumpBtn = document.getElementById('btn-jump'), runBtn = document.getElementById('btn-run');
  jumpBtn.addEventListener('touchstart', e => { e.preventDefault(); player.jump(); }, { passive: false });
  runBtn.addEventListener('touchstart', e => {
    e.preventDefault(); t.runToggle = !t.runToggle; t.run = t.runToggle || t.autoRun; runBtn.classList.toggle('active', t.runToggle);
  }, { passive: false });
  return true;
}

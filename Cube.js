// Home Screen & Menu Logic
var isPlaying = false;
var homeScreen = document.getElementById('home-screen');
var btnPlay = document.getElementById('btn-play');
var btnPlayScramble = document.getElementById('btn-play-scramble');
var btnMenu = document.getElementById('btn-menu');
var btnTheme = document.getElementById('btn-theme');

function startGame(shouldScramble) {
  homeScreen.classList.add('hidden');
  isPlaying = true;
  if (shouldScramble) {
    document.getElementById('scr').click();
  }
}

btnPlay.onclick = function () {
  startGame(false);
};

btnPlayScramble.onclick = function () {
  startGame(true);
};

btnMenu.onclick = function () {
  homeScreen.classList.remove('hidden');
  isPlaying = false;
};

// Theme Switcher (Auto -> Dark -> Light)
var themes = ['auto', 'dark', 'light'];
var themeIndex = 0;

btnTheme.onclick = function () {
  themeIndex = (themeIndex + 1) % themes.length;
  var current = themes[themeIndex];
  if (current === 'auto') {
    document.documentElement.removeAttribute('data-theme');
    btnTheme.textContent = 'Theme: Auto';
  } else {
    document.documentElement.setAttribute('data-theme', current);
    btnTheme.textContent = 'Theme: ' + current.charAt(0).toUpperCase() + current.slice(1);
  }
  setRoom();
};

var box = document.getElementById('c');
var scene = new THREE.Scene();
var cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
cam.position.set(0, 3, 14);
cam.lookAt(0, -0.3, 0);

var rend = new THREE.WebGLRenderer({ antialias: true, alpha: true });
rend.setPixelRatio(Math.min(devicePixelRatio, 2));
rend.shadowMap.enabled = true;
rend.shadowMap.type = THREE.PCFSoftShadowMap;
box.appendChild(rend.domElement);

var root = new THREE.Group();
scene.add(root);
root.rotation.set(0.5, -0.6, 0);
root.position.y = 0.6;

// ---------- Room (wall, tiled floor, shadow) ----------
scene.add(new THREE.AmbientLight(0xffffff, 0.8));
var fill = new THREE.DirectionalLight(0xffffff, 0.35);
fill.position.set(-6, 4, -4);
scene.add(fill);
var sun = new THREE.DirectionalLight(0xffffff, 0.9);
sun.position.set(4, 10, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -6;
sun.shadow.camera.right = 6;
sun.shadow.camera.top = 6;
sun.shadow.camera.bottom = -6;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 30;
scene.add(sun);

var floor = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.8;
floor.receiveShadow = true;
scene.add(floor);

function isDark() {
  var t = document.documentElement.getAttribute('data-theme');
  return t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches);
}

var bgModes = ['Room', 'Sunset', 'Ocean', 'Night', 'Sparkle', 'Sea', 'Blocks', 'My picture'];
var bgIndex = 0, bgUrl = '';
var roomMat = floor.material;
var shadowMat = new THREE.ShadowMaterial({ opacity: 0.3 });
var PIC = function (f) {
  return 'url("images/' + f + '") center / cover no-repeat';
};
var bgCss = {
  Sunset: 'linear-gradient(#ff9a5a, #ffd6a0 60%, #fff1d6)',
  Ocean: 'linear-gradient(#2a7fd4, #7fd0f0 70%, #d8f4ff)',
  Night: 'linear-gradient(#0b0f2a, #26214f 70%, #4a3a7a)',
  Sparkle: PIC('A.jpg'),
  Sea: PIC('C.jpg'),
  Blocks: PIC('D.jpg')
};

function setRoom() {
  var mode = bgModes[bgIndex];
  var custom = mode !== 'Room' && !(mode === 'My picture' && !bgUrl);

  // Gradient or picture: transparent 3D scene over a CSS background
  if (custom) {
    scene.background = null;
    scene.fog = null;
    floor.material = shadowMat;
    box.style.background = mode === 'My picture'
      ? 'url("' + bgUrl + '") center / cover no-repeat'
      : bgCss[mode];
    return;
  }

  // Room
  box.style.background = '';
  floor.material = roomMat;
  var dark = isDark();

  var wall = document.createElement('canvas');
  wall.width = 2;
  wall.height = 256;
  var w = wall.getContext('2d');
  var gr = w.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, dark ? '#2a2c33' : '#9c9c9c');
  gr.addColorStop(1, dark ? '#3d3f48' : '#c6c6c6');
  w.fillStyle = gr;
  w.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(wall);

    var t = document.createElement('canvas');
  t.width = t.height = 512;
  var g = t.getContext('2d');
  var rows = 6, ph = 512 / rows;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 512, 512);

  function plank(x, y, w, h, hue, lit) {
    [x - 512, x, x + 512].forEach(function (px) {
      g.fillStyle = 'hsl(' + hue + ',' + (dark ? 30 : 42) + '%,' + lit + '%)';
      g.fillRect(px + 1, y + 1, w - 2, h - 2);
      // wood grain
      for (var i = 0; i < 9; i++) {
        var gy = y + 3 + ((i * 37 + x) % (h - 6));
        g.fillStyle = 'rgba(0,0,0,' + (0.05 + (i % 3) * 0.04) + ')';
        g.fillRect(px + 2, gy, w - 4, 1 + (i % 2));
      }
      // soft edge shadow
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(px + 1, y + h - 3, w - 2, 2);
    });
  }

  for (var r = 0; r < rows; r++) {
    var cut = (r * 173 + 40) % 256;
    for (var s = 0; s < 2; s++) {
      var hue = 24 + ((r * 7 + s * 13) % 12);
      var lit = (dark ? 22 : 34) + ((r * 5 + s * 9) % 9);
      plank(cut + s * 256, r * ph, 256, ph, hue, lit);
    }
  }

  var tex = new THREE.CanvasTexture(t);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = rend.capabilities.getMaxAnisotropy();
  roomMat.map = tex;
  roomMat.needsUpdate = true;


  scene.fog = new THREE.Fog(dark ? 0x33353d : 0xb0b0b0, 14, 45);
}
setRoom();

// Update the room if the system theme changes while on Auto
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', setRoom);

function size() {
  var w = box.clientWidth, h = box.clientHeight;
  rend.setPixelRatio(Math.min(devicePixelRatio, 2));
  rend.setSize(w, h);
  cam.aspect = w / h;
  // On tall (phone) screens, move the camera back so the cube is never cut off
  var k = Math.max(1, 0.85 / cam.aspect);
  cam.position.set(0, 3 * k, 14 * k);
  cam.lookAt(0, -0.3, 0);
  cam.updateProjectionMatrix();
}
addEventListener('resize', size);
addEventListener('orientationchange', function () { setTimeout(size, 200); });

var COL = [0xd62828, 0xff7f11, 0xffffff, 0xffd60a, 0x1fa34a, 0x1f5fd6]; // +x -x +y -y +z -z
var cubies = [];

// Rounded block with smooth edges
function roundedBox(s, r, n) {
  var g = new THREE.BoxGeometry(s, s, s, n, n, n);
  var pos = g.attributes.position, nor = g.attributes.normal;
  var h = s / 2 - r;
  var v = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (var i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(
      Math.max(-h, Math.min(h, v.x)),
      Math.max(-h, Math.min(h, v.y)),
      Math.max(-h, Math.min(h, v.z))
    );
    d.subVectors(v, c).normalize();
    v.copy(c).addScaledVector(d, r);
    pos.setXYZ(i, v.x, v.y, v.z);
    nor.setXYZ(i, d.x, d.y, d.z);
  }
  return g;
}

// Rounded colored sticker
function stickerGeo(w, r) {
  var s = new THREE.Shape(), x = -w / 2, y = -w / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + w - r);
  s.quadraticCurveTo(x + w, y + w, x + w - r, y + w);
  s.lineTo(x + r, y + w);
  s.quadraticCurveTo(x, y + w, x, y + w - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ShapeGeometry(s);
}

var DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
var bodyGeo = roundedBox(0.96, 0.12, 4);
var stGeo = stickerGeo(0.8, 0.12);
var bodyMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.45, metalness: 0.1 });
var stMats = COL.map(function (col) {
  return new THREE.MeshPhysicalMaterial({
    color: col,
    roughness: 0.3,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.12
  });
});

function build() {
  while (root.children.length) root.remove(root.children[0]);
  cubies = [];
  for (var x = -1; x <= 1; x++) {
    for (var y = -1; y <= 1; y++) {
      for (var z = -1; z <= 1; z++) {
        var c = new THREE.Mesh(bodyGeo, bodyMat);
        c.position.set(x, y, z);
        c.castShadow = true;
        var p = [x == 1, x == -1, y == 1, y == -1, z == 1, z == -1];
        p.forEach(function (on, i) {
          if (!on) return;
          var d = new THREE.Vector3(DIRS[i][0], DIRS[i][1], DIRS[i][2]);
          var m = new THREE.Mesh(stGeo, stMats[i]);
          m.position.copy(d).multiplyScalar(0.484);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
          c.add(m);
        });
        root.add(c);
        cubies.push(c);
      }
    }
  }
}
build();

var queue = [], busy = false, fast = false;
var moveLog = [], solving = false;
// axis, layer, direction (clockwise seen from that face)
var MOVES = {
  F: ['z', 1, -1],
  B: ['z', -1, 1],
  R: ['x', 1, -1],
  L: ['x', -1, 1],
  U: ['y', 1, -1],
  D: ['y', -1, 1]
};

function turn(name, prime) {
  queue.push([name, prime]);
  if (!busy) next();
}

// Raw move used by tap and swipe: dir is +1 or -1 around the +axis
function turnRaw(ax, layer, dir) {
  queue.push({ ax: ax, layer: layer, dir: dir });
  if (!busy) next();
}

function next() {
  if (!queue.length) {
    busy = false;
    return;
  }
  busy = true;
  var q = queue.shift(), ax, layer, dir;
  if (Array.isArray(q)) {
    var mv = MOVES[q[0]];
    ax = mv[0];
    layer = mv[1];
    dir = mv[2] * (q[1] ? -1 : 1);
  } else {
    ax = q.ax;
    layer = q.layer;
    dir = q.dir;
  }
  if (!solving) moveLog.push({ ax: ax, layer: layer, dir: dir });
  var pivot = new THREE.Group();
  root.add(pivot);
  pivot.updateMatrixWorld(true);

  var sel = cubies.filter(function (c) {
    return Math.round(c.position[ax]) === layer;
  });
  sel.forEach(function (c) {
    pivot.attach(c);
  });

  var t0 = performance.now(), dur = (fast ? 70 : 260) / speedF;
  (function step(now) {
    var k = Math.min((now - t0) / dur, 1);
    pivot.rotation[ax] = dir * k * Math.PI / 2;
    if (k < 1) {
      requestAnimationFrame(step);
      return;
    }
    pivot.updateMatrixWorld(true);
    sel.forEach(function (c) {
      root.attach(c);
      c.position.set(Math.round(c.position.x), Math.round(c.position.y), Math.round(c.position.z));
    });
    root.remove(pivot);
    next();
  })(t0);
}

var pad = document.getElementById('pad');
['F', 'R', 'U', 'L', 'D', 'B'].forEach(function (n) {
  var b = document.createElement('button');
  b.textContent = n;
  b.onclick = function () { turn(n, false); };
  pad.appendChild(b);
});

['F', 'R', 'U', 'L', 'D', 'B'].forEach(function (n) {
  var b = document.createElement('button');
  b.textContent = n + '\u2019';
  b.onclick = function () { turn(n, true); };
  pad.appendChild(b);
});

document.getElementById('scr').onclick = function () {
  fast = true;
  var k = Object.keys(MOVES);
  for (var i = 0; i < 20; i++) {
    queue.push([k[Math.floor(Math.random() * 6)], Math.random() < 0.5]);
  }
  queue.push(['U', false], ['U', true]);
  if (!busy) next();
  setTimeout(function wait() {
    if (queue.length) setTimeout(wait, 100);
    else fast = false;
  }, 100);
};

document.getElementById('rst').onclick = function () {
  queue = [];
  moveLog = [];
  fast = false;
  setTimeout(build, 300);
};

addEventListener('keydown', function (e) {
  var k = e.key.toUpperCase();
  if (MOVES[k]) turn(k, e.shiftKey);
});

// ---------- Tap and swipe play ----------
var AXV = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1)
};
var ray = new THREE.Raycaster();

// Find which cubie and which face direction is under the finger
function pick(e) {
  if (busy || queue.length) return null;
  var r = rend.domElement.getBoundingClientRect();
  var v = new THREE.Vector2(
    (e.clientX - r.left) / r.width * 2 - 1,
    -((e.clientY - r.top) / r.height * 2 - 1)
  );
  ray.setFromCamera(v, cam);
  var h = ray.intersectObjects(cubies, false)[0];
  if (!h) return null;

  var n = h.face.normal.clone()
    .transformDirection(h.object.matrixWorld)
    .applyQuaternion(root.quaternion.clone().invert());
  var a = 'x';
  if (Math.abs(n.y) > Math.abs(n[a])) a = 'y';
  if (Math.abs(n.z) > Math.abs(n[a])) a = 'z';
  var s = n[a] > 0 ? 1 : -1;

  return {
    pos: h.object.position.clone(),
    a: a,
    s: s,
    n: AXV[a].clone().multiplyScalar(s)
  };
}

// Turn the layer that matches the swipe direction
// Start turning the layer under the finger. The layer then follows the drag.
function startLayerDrag(hit, dx, dy) {
  var W = rend.domElement.clientWidth / 2;
  var H = rend.domElement.clientHeight / 2;
  var r = hit.pos.clone().add(hit.n.clone().multiplyScalar(0.5));
  var p0 = root.localToWorld(r.clone()).project(cam);
  var eps = 0.05, best = null;
  ['x', 'y', 'z'].forEach(function (a) {
    if (a === hit.a) return;
    var t = AXV[a].clone().cross(r);
    var p1 = root.localToWorld(r.clone().add(t.multiplyScalar(eps))).project(cam);
    var sx = (p1.x - p0.x) * W / eps;
    var sy = -(p1.y - p0.y) * H / eps;
    var d = sx * dx + sy * dy;
    if (!best || Math.abs(d) > Math.abs(best.d)) best = { a: a, d: d, sx: sx, sy: sy };
  });
  if (!best) return null;

  var layer = Math.round(hit.pos[best.a]);
  var pivot = new THREE.Group();
  root.add(pivot);
  pivot.updateMatrixWorld(true);
  var sel = cubies.filter(function (c) {
    return Math.round(c.position[best.a]) === layer;
  });
  sel.forEach(function (c) { pivot.attach(c); });
  busy = true;
  return { ax: best.a, layer: layer, pivot: pivot, sel: sel, sx: best.sx, sy: best.sy, angle: 0 };
}

// Rotate the layer while the finger moves
function updateLayerDrag(L, dx, dy) {
  var len2 = L.sx * L.sx + L.sy * L.sy;
  if (len2 < 1) return;
  var a = (dx * L.sx + dy * L.sy) / len2;
  L.angle = Math.max(-Math.PI, Math.min(Math.PI, a));
  L.pivot.rotation[L.ax] = L.angle;
}

// Let go: snap to the nearest quarter turn
function endLayerDrag(L) {
  var q = Math.PI / 2;
  var k = Math.trunc(L.angle / q + Math.sign(L.angle) * 0.6);
  k = Math.max(-2, Math.min(2, k));
  var from = L.angle, to = k * q;
  var t0 = performance.now(), dur = 120 / speedF;
  (function step(now) {
    var f = Math.min((now - t0) / dur, 1);
    L.pivot.rotation[L.ax] = from + (to - from) * f;
    if (f < 1) {
      requestAnimationFrame(step);
      return;
    }
    L.pivot.updateMatrixWorld(true);
    L.sel.forEach(function (c) {
      root.attach(c);
      c.position.set(Math.round(c.position.x), Math.round(c.position.y), Math.round(c.position.z));
    });
    root.remove(L.pivot);
    if (!solving) {
      for (var i = 0; i < Math.abs(k); i++) {
        moveLog.push({ ax: L.ax, layer: L.layer, dir: k > 0 ? 1 : -1 });
      }
    }
    next();
  })(t0);
}

var gest = null, lx = 0, ly = 0;

rend.domElement.addEventListener('pointerdown', function (e) {
  if (!homeScreen.classList.contains('hidden')) return;
  lx = e.clientX;
  ly = e.clientY;
  gest = { x: e.clientX, y: e.clientY, hit: pick(e), done: false, live: null };
});

addEventListener('pointermove', function (e) {
  if (!gest) return;
  var dx = e.clientX - gest.x, dy = e.clientY - gest.y;
  if (gest.hit) {
    if (!gest.done && Math.hypot(dx, dy) > 10) {
      gest.done = true;
      gest.live = startLayerDrag(gest.hit, dx, dy);
    }
    if (gest.live) updateLayerDrag(gest.live, dx, dy);
  } else {
    root.rotation.y += (e.clientX - lx) * 0.01;
    root.rotation.x += (e.clientY - ly) * 0.01;
    root.rotation.x = Math.max(-1.74, Math.min(1.4, root.rotation.x));
  }
  lx = e.clientX;
  ly = e.clientY;
});

addEventListener('pointerup', function (e) {
  if (gest && gest.live) {
    endLayerDrag(gest.live);
  } else if (gest && gest.hit && !gest.done &&
      Math.hypot(e.clientX - gest.x, e.clientY - gest.y) < 10) {
    turnRaw(gest.hit.a, gest.hit.s, -gest.hit.s);
  }
  gest = null;
});

addEventListener('pointercancel', function () {
  if (gest && gest.live) endLayerDrag(gest.live);
  gest = null;
});
size();
(function loop() {
  rend.render(scene, cam);
  requestAnimationFrame(loop);
})();
// Background button
var btnBg = document.getElementById('btn-bg');
var bgFile = document.getElementById('bg-file');

btnBg.onclick = function () {
  bgIndex = (bgIndex + 1) % bgModes.length;
  btnBg.textContent = 'Background: ' + bgModes[bgIndex];
  if (bgModes[bgIndex] === 'My picture' && !bgUrl) bgFile.click();
  setRoom();
};

bgFile.onchange = function () {
  var f = bgFile.files[0];
  if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    bgUrl = r.result;
    setRoom();
  };
  r.readAsDataURL(f);
};
size();
var floatOn = true, lastTouch = -99999, bobT = 0, prevT = 0;

function touched() {
  lastTouch = performance.now();
}
addEventListener('pointerdown', touched);
addEventListener('pointerup', touched);

(function loop(now) {
  now = now || 0;
  var dt = now - prevT;
  prevT = now;
  if (floatOn && !gest && now - lastTouch > 60000) {
    root.rotation.y += 0.003;
    bobT += dt;
    root.position.y = 0.6 + Math.sin(bobT / 900) * 0.15;
  }
  rend.render(scene, cam);
  requestAnimationFrame(loop);
})();
// Solve button: play every move backwards
function solve() {
  if (busy || queue.length || !moveLog.length) return;
  solving = true;
  fast = true;
  for (var i = moveLog.length - 1; i >= 0; i--) {
    var m = moveLog[i];
    queue.push({ ax: m.ax, layer: m.layer, dir: -m.dir });
  }
  moveLog = [];
  next();
  setTimeout(function wait() {
    if (busy || queue.length) setTimeout(wait, 100);
    else {
      solving = false;
      fast = false;
    }
  }, 100);
}
document.getElementById('slv').onclick = solve;
// How to Solve screen
var guide = document.getElementById('guide');
document.getElementById('btn-guide').onclick = function () {
  guide.classList.remove('hidden');
};
document.getElementById('guide-close').onclick = function () {
  guide.classList.add('hidden');
};
// Step cards for the guide
var SC = { W: '#ffffff', Y: '#ffd60a', R: '#d62828', O: '#ff7f11', G: '#1fa34a', B: '#1f5fd6', g: '#9a9a9a' };

function cubeSvg(top, left, right) {
  var c = 14, h = 0.866 * c, cx = 52, cy = 46, out = '';
  function P(x, y, z) {
    return (cx + (x - y) * h).toFixed(1) + ',' + (cy + (x + y) * 0.5 * c - z * c).toFixed(1);
  }
  function poly(pts, col) {
    return '<polygon points="' + pts.join(' ') + '" fill="' + SC[col] + '" stroke="#111" stroke-width="1"/>';
  }
  var i, j, r, q, k;
  for (i = 0; i < 3; i++) {
    for (j = 0; j < 3; j++) {
      out += poly([P(i, j, 3), P(i + 1, j, 3), P(i + 1, j + 1, 3), P(i, j + 1, 3)], top[i * 3 + j]);
    }
  }
  for (r = 0; r < 3; r++) {
    for (q = 0; q < 3; q++) {
      k = 2 - r;
      out += poly([P(q, 3, k), P(q + 1, 3, k), P(q + 1, 3, k + 1), P(q, 3, k + 1)], left[r * 3 + q]);
      j = 2 - q;
      out += poly([P(3, j, k), P(3, j + 1, k), P(3, j + 1, k + 1), P(3, j, k + 1)], right[r * 3 + q]);
    }
  }
  return '<svg viewBox="0 0 104 92">' + out + '</svg>';
}

function chips(s) {
  return s.split(' ').map(function (m) {
    var l = m.charAt(0), x = m.slice(1);
    var sym = x === "'" ? '\u21BA' : (x === '2' ? '2' : '\u21BB');
    return '<span class="mv"><b>' + l + '</b><i>' + sym + '</i></span>';
  }).join('');
}

var A9 = function (s) { return s.split(''); };

var STEPS = [
  {
    t: 'White cross',
    d: 'Put the 4 white edge pieces around the white center, matching the side colors. No fixed moves, work it out by eye.',
    top: A9('gWgWWWgWg'), left: A9('gGggGgggg'), right: A9('gRggRgggg'),
    algs: []
  },
  {
    t: 'White corners',
    d: 'Finish the white face by placing the 4 white corners.',
    top: A9('WWWWWWWWW'), left: A9('GGGgGgggg'), right: A9('RRRgRgggg'),
    algs: [['Repeat until the corner is right', "R' D' R D"]]
  },
  {
    t: 'Middle layer',
    d: 'Move the 4 middle edge pieces into their spots.',
    top: A9('WWWWWWWWW'), left: A9('GGGGGGggg'), right: A9('RRRRRRggg'),
    algs: [
      ['Edge goes right', "U R U' R' U' F' U F"],
      ['Edge goes left', "U' L' U L U F U' F'"]
    ]
  },
  {
    t: 'Yellow cross',
    d: 'Turn the cube over so yellow is on top, then make the yellow cross.',
    top: A9('gYgYYYgYg'), left: A9('gggGGGGGG'), right: A9('gggRRRRRR'),
    algs: [
      ['Make the cross (repeat)', "F R U R' U' F'"],
      ['Swap the edges', "R U R' U R U2 R' U"]
    ]
  },
  {
    t: 'Yellow corners',
    d: 'Put the yellow corners in place, then turn each one the right way.',
    top: A9('YYYYYYYYY'), left: A9('GGGGGGGGG'), right: A9('RRRRRRRRR'),
    algs: [
      ['Place the corners', "U R U' L' U R' U' L"],
      ['Turn a corner (repeat)', "R' D' R D"]
    ]
  }
];

document.getElementById('guide-steps').innerHTML = STEPS.map(function (s, n) {
  var algs = s.algs.map(function (a) {
    return '<div class="alg"><span>' + a[0] + '</span><div class="mvs">' + chips(a[1]) + '</div></div>';
  }).join('');
  return '<div class="step"><div class="step-top"><div class="step-pic">' +
    cubeSvg(s.top, s.left, s.right) +
    '</div><div><div class="step-badge">STEP ' + (n + 1) + '</div><h3>' + s.t +
    '</h3><p>' + s.d + '</p></div></div>' + algs + '</div>';
}).join('');
// Guide open/close (safe version)
var guide = document.getElementById('guide');
document.addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b || !guide) return;
  if (b.id === 'btn-guide') guide.classList.remove('hidden');
  if (b.id === 'guide-close') guide.classList.add('hidden');
});
// ---------- Moves panel ----------
var SLICE = { M: ['x', 0, 1], E: ['y', 0, 1], S: ['z', 0, -1] };
var movesPanel = document.getElementById('moves-panel');
var seqIn = document.getElementById('seq');
var seqMsg = document.getElementById('seq-msg');
var seqHelp = seqMsg.textContent;

// Turn text like "R U' F2" into a list of moves
function parseSeq(text) {
  var out = [];
  var toks = text.replace(/[\u2019\u2018`]/g, "'").trim().split(/\s+/);
  for (var i = 0; i < toks.length; i++) {
    if (!toks[i]) continue;
    var m = /^([FRUBLDMES])(2)?(')?$/.exec(toks[i].toUpperCase());
    if (!m) return { bad: toks[i] };
    var mv = MOVES[m[1]] || SLICE[m[1]];
    var dir = mv[2] * (m[3] ? -1 : 1);
    for (var k = 0; k < (m[2] ? 2 : 1); k++) {
      out.push({ ax: mv[0], layer: mv[1], dir: dir });
    }
  }
  return { moves: out };
}

function play(moves) {
  if (!moves.length) return;
  if (moves.length > 8) {
    fast = true;
    setTimeout(function wait() {
      if (busy || queue.length) setTimeout(wait, 100);
      else fast = false;
    }, 100);
  }
  moves.forEach(function (m) { queue.push(m); });
  if (!busy) next();
}

function applySeq() {
  var res = parseSeq(seqIn.value);
  if (res.bad) {
    seqMsg.textContent = '"' + res.bad + '" is not a move.';
    seqMsg.className = 'err';
    return;
  }
  seqMsg.textContent = seqHelp;
  seqMsg.className = '';
  play(res.moves);
}

// Tap buttons: slices, primes, normal turns
var GRID = [
  ['S', "F'", 'F'], ["S'", "U'", 'U'], ["E'", "R'", 'R'],
  ['E', "B'", 'B'], ["M'", "L'", 'L'], ['M', "D'", 'D']
];
var BTNCOL = { F: '#1fa34a', U: '#ffffff', R: '#d62828', B: '#1f5fd6', L: '#ff7f11', D: '#ffd60a' };
var grid = document.getElementById('mp-grid');
GRID.forEach(function (row) {
  row.forEach(function (label) {
    var b = document.createElement('button');
    b.textContent = label;
    var c = BTNCOL[label.charAt(0)];
    if (c) {
      b.style.background = c;
      b.style.borderColor = c;
      b.style.color = (label.charAt(0) === 'U' || label.charAt(0) === 'D') ? '#111' : '#fff';
    }
    var mv = parseSeq(label).moves[0];
    b.addEventListener('pointerenter', function () { showArrows(mv); });
    b.addEventListener('pointerdown', function () { showArrows(mv); });
    b.addEventListener('pointerleave', hideArrows);
    b.addEventListener('pointercancel', hideArrows);
    b.onclick = function () { hideArrows(); play(parseSeq(label).moves); };
    grid.appendChild(b);
  });
});

document.getElementById('seq-go').onclick = applySeq;
seqIn.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') applySeq();
});
document.getElementById('btn-moves').onclick = function () {
  movesPanel.hidden = !movesPanel.hidden;
};
document.getElementById('mp-close').onclick = function () {
  movesPanel.hidden = true;
};

// Keyboard: F R U L D B, plus M E S (Shift = reverse). Ignored while typing.
addEventListener('keydown', function (e) {
  if (e.targetdir.tagName === 'INPUT') return;
  var k = e.key.toUpperCase();
  if (MOVES[k]) {
    turn(k, e.shiftKey);
  } else if (SLICE[k]) {
    play([{ ax: SLICE[k][0], layer: SLICE[k][1], dir: SLICE[k][2] * (e.shiftKey ? -1 : 1) }]);
  }
});
// ---------- Direction arrows ----------
var arrowGroup = new THREE.Group();
root.add(arrowGroup);

var arrowGeo = (function () {
  var s = new THREE.Shape();
  s.moveTo(-0.3, -0.07);
  s.lineTo(0.06, -0.07);
  s.lineTo(0.06, -0.17);
  s.lineTo(0.33, 0);
  s.lineTo(0.06, 0.17);
  s.lineTo(0.06, 0.07);
  s.lineTo(-0.3, 0.07);
  s.closePath();
  return new THREE.ShapeGeometry(s);
})();

var arrowMat = new THREE.MeshBasicMaterial({
  color: 0x111111,
  transparent: true,
  opacity: 0.75,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4
});

function hideArrows() {
  while (arrowGroup.children.length) arrowGroup.remove(arrowGroup.children[0]);
}

// Draw an arrow on every sticker of the layer, pointing the way it will turn
function showArrows(mv) {
  hideArrows();
  if (busy) return;
  if (!arrowGroup.parent) root.add(arrowGroup);
  var a = AXV[mv.ax];

  cubies.forEach(function (c) {
    if (Math.round(c.position[mv.ax]) !== mv.layer) return;
    DIRS.forEach(function (d) {
      var n = new THREE.Vector3(d[0], d[1], d[2]);
      if (Math.abs(n.dot(a)) > 0.5) return;            // only the ring around the turn
      if (Math.round(c.position.dot(n)) !== 1) return; // sticker must exist on this side

      var p = c.position.clone().add(n.clone().multiplyScalar(0.49));
      var t = new THREE.Vector3().crossVectors(a, p).multiplyScalar(mv.dir);
      t.addScaledVector(n, -t.dot(n));
      if (t.lengthSq() < 0.01) return;
      t.normalize();
      var y = new THREE.Vector3().crossVectors(n, t);

      var m = new THREE.Mesh(arrowGeo, arrowMat);
      m.position.copy(p);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, y, n));
      m.scale.setScalar(0.9);
      arrowGroup.add(m);
    });
  });
}
// ---------- Speed slider ----------
var speedF = 1;
var speedNames = ['Slowest', 'Slower', 'Slow', 'Easy', 'Normal', 'Fast', 'Faster', 'Very fast', 'Super fast', 'Instant'];
var speedEl = document.getElementById('speed');
var speedVal = document.getElementById('speed-val');

speedEl.oninput = function () {
  var v = Number(speedEl.value);
  speedF = Math.pow(1.4, v - 5);
  speedVal.textContent = speedNames[v - 1];
};
// ---------- Solution panel ----------
var solPanel = document.getElementById('sol-panel');
var solBox = document.getElementById('sol-moves');
var solCount = document.getElementById('sol-count');
var solOpen = false, sol = [], solIdx = 0, solTimer = null, solDir = 0;

var NAMES = {
  x1: ['R', -1], 'x-1': ['L', 1], x0: ['M', 1],
  y1: ['U', -1], 'y-1': ['D', 1], y0: ['E', 1],
  z1: ['F', -1], 'z-1': ['B', 1], z0: ['S', -1]
};

function solLabel(m) {
  var nm = NAMES[m.ax + m.layer];
  if (m.n === 2) return nm[0] + '2';
  return nm[0] + (m.n === nm[1] ? '' : "'");
}

// Reverse your moves and merge repeats (R R becomes R2)
function buildSolution() {
  var out = [];
  for (var i = moveLog.length - 1; i >= 0; i--) {
    var m = moveLog[i], d = -m.dir, top = out[out.length - 1];
    if (top && top.ax === m.ax && top.layer === m.layer) {
      top.n = ((top.n + d) % 4 + 4) % 4;
      if (top.n === 3) top.n = -1;
      if (top.n === 0) out.pop();
    } else {
      out.push({ ax: m.ax, layer: m.layer, n: d });
    }
  }
  return out;
}

function solStep(i, back) {
  var m = sol[i];
  var dir = (back ? -1 : 1) * (m.n === 2 ? 1 : m.n);
  for (var k = 0; k < (m.n === 2 ? 2 : 1); k++) {
    queue.push({ ax: m.ax, layer: m.layer, dir: dir });
  }
  if (!busy) next();
}

function solRender() {
  solBox.innerHTML = '';
  var nowEl = null;
  sol.forEach(function (m, i) {
    var s = document.createElement('span');
    s.textContent = solLabel(m);
    s.className = 'sol-chip' + (i < solIdx ? ' done' : '') + (i === solIdx ? ' now' : '');
    if (i === solIdx) nowEl = s;
    solBox.appendChild(s);
  });
  if (nowEl) nowEl.scrollIntoView({ block: 'nearest' });
  solCount.textContent = 'Move ' + solIdx + ' of ' + sol.length;
  document.getElementById('sol-prev').disabled = solIdx === 0;
  document.getElementById('sol-next').disabled = solIdx === sol.length;
}

function solNext() {
  if (busy || queue.length || solIdx >= sol.length) return false;
  solStep(solIdx, false);
  solIdx++;
  solRender();
  return true;
}

function solPrev() {
  if (busy || queue.length || solIdx <= 0) return false;
  solIdx--;
  solStep(solIdx, true);
  solRender();
  return true;
}

function solStop() {
  clearTimeout(solTimer);
  solDir = 0;
  document.getElementById('sol-play').textContent = 'Play';
  document.getElementById('sol-rev').textContent = 'Reverse';
}

function solRun(dir) {
  if (solDir === dir) { solStop(); return; }
  solStop();
  solDir = dir;
  document.getElementById(dir > 0 ? 'sol-play' : 'sol-rev').textContent = 'Pause';
  (function tick() {
    if (solDir !== dir) return;
    if (!busy && !queue.length) {
      var ok = dir > 0 ? solNext() : solPrev();
      if (!ok) { solStop(); return; }
    }
    solTimer = setTimeout(tick, 60);
  })();
}

function openSolution() {
  if (busy || queue.length || !moveLog.length || solOpen) return;
  sol = buildSolution();
  solIdx = 0;
  if (!sol.length) { moveLog = []; return; }
  solOpen = true;
  solving = true;
  fast = false;
  document.body.classList.add('sol-open');
  if (typeof movesPanel !== 'undefined') movesPanel.hidden = true;
  solPanel.hidden = false;
  solRender();
}

function closeSolution() {
  solStop();
  // keep Solve working for the moves that are left
  var rest = [];
  for (var i = sol.length - 1; i >= solIdx; i--) {
    var m = sol[i], d = -(m.n === 2 ? 1 : m.n);
    for (var k = 0; k < (m.n === 2 ? 2 : 1); k++) {
      rest.push({ ax: m.ax, layer: m.layer, dir: d });
    }
  }
  moveLog = rest;
  solOpen = false;
  solPanel.hidden = true;
  document.body.classList.remove('sol-open');
  (function finish() {
    if (busy || queue.length) { setTimeout(finish, 50); return; }
    solving = false;
  })();
}

document.getElementById('slv').onclick = openSolution;
document.getElementById('sol-next').onclick = function () { solStop(); solNext(); };
document.getElementById('sol-prev').onclick = function () { solStop(); solPrev(); };
document.getElementById('sol-play').onclick = function () { solRun(1); };
document.getElementById('sol-rev').onclick = function () { solRun(-1); };
document.getElementById('sol-exit').onclick = closeSolution;

// While the panel is open, block dragging layers and the keyboard
var _pick = pick;
pick = function (e) { return solOpen ? null : _pick(e); };
addEventListener('keydown', function (e) {
  if (solOpen) e.stopImmediatePropagation();
}, true);
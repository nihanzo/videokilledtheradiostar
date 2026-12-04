/* Handy V2: Video-Reihe in WebGL (ohne three.js). Jedes Video ist eine feine Gitterfläche, die sich beim Scrollen je nach Tempo
   zur Bildschirmmitte hin wölbt (Stimmung wie mattjinn.com/videos, dort waagrecht – hier senkrecht).
   Der Director in startpage-mobile-v2.html rechnet Lage + Tempo aus und ruft draw() in jedem Bild auf.
   window.__vidGL(canvas, anzahl) -> null (kein WebGL) oder { resize, image, frame, draw, clear } */
window.__vidGL = function(cv, n){
  const gl = cv.getContext('webgl', { alpha:true, antialias:true, premultipliedAlpha:true });
  if(!gl) return null;
  const VS = `
    attribute vec2 a;                      // 0..1, oben links = 0
    uniform vec2 uVp; uniform vec4 uR;     // Bildschirm; Mitte x, y, Breite, Höhe (CSS-px)
    uniform float uS;                      // Wölbung 0..0.5
    varying vec2 vUv;
    float bump(float t){ return 4.0*t*(1.0 - t); }
    void main(){
      vUv = a;
      vec2 p = uR.xy + (a - 0.5)*uR.zw, s = clamp(p/uVp, 0.0, 1.0), c = uVp*0.5;
      float b = bump(s.y), z = uS*(b*b*b + bump(s.x));   // Laufrichtung (senkrecht) spitzer, quer flacher
      p = c + (p - c)*5.0/(5.0 - z);                     // Kamera 5 Einheiten entfernt
      vec2 q = p/uVp*2.0 - 1.0;
      gl_Position = vec4(q.x, -q.y, 0.0, 1.0);
    }`;
  const FS = `
    precision mediump float;
    uniform sampler2D uT; uniform float uReady, uBreath; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(uT, vUv).rgb;
      c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, uReady);           // lädt noch: grau mit atmendem weißen Rand
      float v = smoothstep(mix(0.34, 0.15, uBreath), mix(0.92, 0.80, uBreath), distance(vUv, vec2(0.5)));
      gl_FragColor = vec4(mix(c, vec3(1.0), v*mix(0.78, 1.0, uBreath)*(1.0 - uReady)), 1.0);
    }`;
  const sh = (t, src)=>{ const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const NX = 16, NY = 24, pos = [], idx = [], tex = [];
  for(let y = 0; y <= NY; y++) for(let x = 0; x <= NX; x++) pos.push(x/NX, y/NY);
  for(let y = 0; y < NY; y++) for(let x = 0; x < NX; x++){ const i = y*(NX + 1) + x; idx.push(i, i + NX + 1, i + 1, i + 1, i + NX + 1, i + NX + 2); }
  let U = null, lost = false;
  function init(){
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    U = {}; ['uVp', 'uR', 'uS', 'uT', 'uReady', 'uBreath'].forEach((k)=>{ U[k] = gl.getUniformLocation(pr, k); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for(let i = 0; i < n; i++){
      tex[i] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([40, 38, 46]));
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
        .forEach(([k, v])=>gl.texParameteri(gl.TEXTURE_2D, k, v));
    }
    return true;
  }
  if(!init()) return null;
  const last = [];                                       // letztes Bild je Fläche (für den Fall, dass das Handy den WebGL-Kontext verwirft)
  cv.addEventListener('webglcontextlost', (e)=>{ e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', ()=>{ lost = !init(); if(!lost) last.forEach((s, i)=>{ if(s) put(i, s); }); });
  function put(i, src){
    if(lost) return false;
    try{ gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); last[i] = src; return true; }catch(_){ return false; }
  }
  let W = 0, H = 0;
  return {
    resize(w, h){
      const k = Math.min(devicePixelRatio || 1, 2), a = Math.round(w*k), b = Math.round(h*k);
      W = w; H = h; if(cv.width !== a || cv.height !== b){ cv.width = a; cv.height = b; }
    },
    image:put, frame:put,
    clear(){ if(!lost){ gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
    draw(list, speed, sec){                              // list = [{i, x, y, w, h, ready}]
      if(lost) return;
      gl.viewport(0, 0, cv.width, cv.height); this.clear();
      gl.uniform2f(U.uVp, W, H); gl.uniform1f(U.uS, speed); gl.uniform1i(U.uT, 0);
      for(const o of list){
        gl.bindTexture(gl.TEXTURE_2D, tex[o.i]);
        gl.uniform4f(U.uR, o.x, o.y, o.w, o.h); gl.uniform1f(U.uReady, o.ready);
        gl.uniform1f(U.uBreath, 0.5 - 0.5*Math.cos(sec*1.6 + o.i*1.4));
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
    }
  };
};

/* Filme laden: __film.url(r2-adresse) = Adresse, die gerade benutzt werden soll; __film.watch(video):
   R2 nicht erreichbar oder ohne CORS-Regel -> ab da die lokalen Dateien (assets/video/mobil/, gibt es nur auf dem Mac);
   steht der Film, obwohl er laufen soll (7 s kein neues Bild und nichts Neues geladen; readyState sagt dann oft trotzdem „bereit“) -> an derselben Stelle neu laden, höchstens 3x je Film */
window.__film = {
  local:false,
  url(u){ return this.local ? 'assets/video/mobil/' + u.split('/').pop() : u; },
  watch(v){
    let src = '', at = -1, end = -1, n = 0, tries = 0;
    v.addEventListener('error', ()=>{
      const u = v.getAttribute('src'); if(!u || !u.startsWith('http')) return;
      const run = !v.paused; this.local = true; v.src = this.url(u); if(run) v.play().catch(()=>{});
    });
    setInterval(()=>{
      const u = v.getAttribute('src') || ''; if(u !== src){ src = u; tries = n = 0; }
      const e = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0, t = v.currentTime;
      n = u && !v.paused && !v.ended && !document.hidden && t === at && e === end ? n + 1 : 0; at = t; end = e;
      if(n < 7 || tries >= 3) return;
      n = 0; tries++;
      v.addEventListener('loadedmetadata', ()=>{ if(t > 0) v.currentTime = t; }, { once:true });
      v.load(); v.play().catch(()=>{});
    }, 1000);
  }
};

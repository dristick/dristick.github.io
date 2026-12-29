// вода в бассейне: картинка колышется, круги расходятся, утка и круг плавают
(function () {
  var W = {wide: {h: .4849, top: .6385, k: 1.144, z: 2.572, f: .9167}, tall: {h: .519, top: .6365, k: 3.43, z: 1.766, f: 1.889}};
  var c, g, prog, U, img = {}, tex = {}, shown = '', box = [0, 0, 1, 1], kind = '', drops = [], raft, t0 = performance.now(), dead = false;

  var VS = 'attribute vec2 a;uniform vec2 V;varying vec2 p;void main(){p=vec2(a.x+1.,1.-a.y)*.5*V;gl_Position=vec4(a,0.,1.);}';
  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'uniform sampler2D t;uniform vec4 B;uniform float T;uniform vec3 G;uniform vec2 C;uniform vec4 R[8];varying vec2 p;',
    // наклон волны в точке бассейна
    'vec2 wave(vec2 q,float far){vec2 s=vec2(0.);vec2 k;',
    'k=vec2(3.1,1.7);s+=k*cos(dot(k,q)+T*1.35)*.0090;',
    'k=vec2(-2.2,3.6);s+=k*cos(dot(k,q)+T*1.7+1.3)*.0075;',
    'k=vec2(5.6,-2.9);s+=k*cos(dot(k,q)-T*2.3+.7)*.0048;',
    'k=vec2(-7.4,-5.2);s+=k*cos(dot(k,q)+T*2.9+4.)*.0034*far;',
    'k=vec2(9.8,6.1);s+=k*cos(dot(k,q)-T*3.6+2.)*.0024*far;',
    'k=vec2(3.,-13.);s+=k*cos(dot(k,q)+T*3.1)*.0018*far;return s;}',
    'float net(vec2 q){vec2 a=q;float v=0.;for(int i=0;i<3;i++){float n=float(i);a=q+vec2(cos(T*.9-n+a.x*1.4)+sin(T*.7+a.y*1.2),sin(T*.8-n*1.3+a.y*1.3)+cos(T*.6+a.x*1.1));v+=1./length(vec2(q.x/(sin(a.x+T*.3)*14.+.01),q.y/(cos(a.y+T*.2)*14.+.01)));}return clamp(pow(abs(1.17-pow(v/3./9.,.7)),5.),0.,1.);}',
    'void main(){vec2 u=(p-B.xy)/B.zw;float d=u.y-G.x;float side=G.z*d-.010-abs(u.x-.5);',
    'float m=clamp((u.y-G.y)*90.,0.,1.)*clamp(side*70.,0.,1.);',
    // над водой только слабые зайчики на плитке
    'if(m<=0.){float e=smoothstep(.30,.0,G.y-u.y)*step(u.y,G.y+.4)*smoothstep(.06,.34,abs(u.x-.5));float n=sin(u.x*61.+sin(u.y*37.+T*.8)*2.+T*.6)*sin(u.y*83.+sin(u.x*29.-T*.7)*2.-T*.9);n=smoothstep(.55,1.,n*.5+.5);float k=n*e*.07;gl_FragColor=vec4(vec3(.75,1.,.95)*k,0.);return;}',
    'float z=C.x/d;vec2 q=vec2((u.x-.5)*z/C.y,z);vec2 s=wave(q,smoothstep(.02,.16,d));',
    'for(int i=0;i<8;i++){vec4 r=R[i];if(r.w>0.){vec2 v=q-r.xy;float l=length(v)+.001;float w=l-r.z*1.15;s+=v/l*cos(w*15.)*exp(-w*w*9.)*r.w*.22;}}',
    'vec2 o=vec2(s.x*(.16*d+.012),s.y*d*.42);vec2 w=u+o*m;w.y=clamp(w.y,G.y+.004,.998);float L=G.z*(w.y-G.x)-.016;w.x=.5+clamp(w.x-.5,-L,L);',
    'vec3 c=texture2D(t,w).rgb;float b=dot(c,vec3(.3,.6,.1));',
    // свет на дне переливается, на гребнях блестит
    'float a=net(q*1.5);c+=c*(a*.40-.08)*smoothstep(.02,.12,d);c+=vec3(.8,1.,.97)*pow(clamp(.5+s.y*4.5+s.x*2.,0.,1.),9.)*(.10+b*.35);',
    'gl_FragColor=vec4(c,1.)*m;}'].join('\n');

  function shader(type, src) { var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); return s }

  function init() {
    c = document.createElement('canvas'); c.id = 'voda';
    g = c.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power'});
    if (!g) { dead = true; return }
    try {
      prog = g.createProgram(); g.attachShader(prog, shader(g.VERTEX_SHADER, VS)); g.attachShader(prog, shader(g.FRAGMENT_SHADER, FS)); g.linkProgram(prog);
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(prog));
    } catch (e) { console.warn('вода не завелась', e); dead = true; return }
    g.useProgram(prog); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    var a = g.getAttribLocation(prog, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    U = {}; ['V', 'B', 'T', 'G', 'C', 'R'].forEach(function (k) { U[k] = g.getUniformLocation(prog, k) });
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead = true; c.remove() });
  }

  window.voda = {
    // поставить по месту: картинка бассейна уже на странице
    place: function (host, pic, b, phone, vw, vh) {
      if (!c && !dead) init();
      if (!raft) { raft = document.createElement('div'); raft.id = 'raft'; raft.innerHTML = '<i id="krug"></i><i id="utka"></i>' }
      kind = phone ? 'tall' : 'wide'; box = b; raft.className = kind;
      raft.style.cssText = 'left:' + b[0] + 'px;top:' + b[1] + 'px;width:' + b[2] + 'px;height:' + b[3] + 'px';
      if (!dead) {
        var q = Math.min(devicePixelRatio || 1, 1.5);
        if (c.width !== Math.round(vw * q) || c.height !== Math.round(vh * q)) { c.width = Math.round(vw * q); c.height = Math.round(vh * q) }
        if (c.parentNode !== host) host.append(c);
        c.vw = vw; c.vh = vh; img[kind] = pic;
      }
      if (raft.parentNode !== host) host.append(raft);
    },
    drop: function (u, v, k) { var w = W[kind], d = v - w.h; if (d <= 0) return; drops.push({x: (u - .5) * w.z / d / w.f, z: w.z / d, t: performance.now(), k: k}); if (drops.length > 8) drops.shift() },
    quack: function () { var e = document.getElementById('utka'); if (e && e.animate) e.animate([{transform: 'none'}, {transform: 'translateY(-16%) rotate(-9deg)', offset: .3}, {transform: 'translateY(5%) rotate(5deg)', offset: .62}, {transform: 'none'}], {duration: 620, easing: 'ease-out', composite: 'add'}) },
    draw: function (now) {
      if (dead || !c || !img[kind]) return;
      var p = img[kind], w = W[kind];
      if (!p.complete || !p.naturalWidth) return;
      if (tex[kind] === undefined || shown !== p.src) {
        tex[kind] = tex[kind] || g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex[kind]); shown = p.src;
        g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, p);
        [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(function (k) { g.texParameteri(g.TEXTURE_2D, k[0], k[1]) });
      }
      var r = new Float32Array(32), ms = performance.now();
      drops = drops.filter(function (d) { return ms - d.t < 3200 });
      drops.forEach(function (d, i) { var s = (ms - d.t) / 1000; r.set([d.x, d.z, s, d.k * Math.exp(-s * 1.3)], i * 4) });
      g.viewport(0, 0, c.width, c.height); g.uniform2f(U.V, c.vw, c.vh); g.uniform4fv(U.B, box); g.uniform1f(U.T, (ms - t0) / 1000);
      g.uniform3f(U.G, w.h, w.top, w.k); g.uniform2f(U.C, w.z, w.f); g.uniform4fv(U.R, r); g.drawArrays(g.TRIANGLES, 0, 3);
    }
  };
})();

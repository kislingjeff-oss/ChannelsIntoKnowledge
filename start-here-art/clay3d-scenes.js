const Q=new URLSearchParams(location.search), NAME=Q.get('s')||'hero', W=+Q.get('w')||1200, H=+Q.get('h')||900;
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true});
renderer.setPixelRatio(1); renderer.setSize(W,H); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;

// seeded random so renders repeat
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647; return (seed-1)/2147483646;};
const bump=(()=>{ const n=256,c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d');
  const im=g.createImageData(n,n); for(let i=0;i<n*n;i++){ const v=128+(rnd()-0.5)*110; im.data.set([v,v,v,255],i*4); } g.putImageData(im,0,0);
  const c2=document.createElement('canvas'); c2.width=c2.height=n; const g2=c2.getContext('2d'); g2.filter='blur(1.4px)'; g2.drawImage(c,0,0); g2.filter='none';
  g2.globalAlpha=0.2; g2.strokeStyle='#000'; g2.lineWidth=1.2;
  for(let k=0;k<16;k++){ const x=rnd()*n,y=rnd()*n; for(let r=3;r<26;r+=3.2){ g2.beginPath(); g2.ellipse(x,y,r,r*0.75,rnd(),0,Math.PI*1.6); g2.stroke(); } }
  const t=new THREE.CanvasTexture(c2); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(2,2); return t; })();
const mats={};
function clay(hex,o={}){ const key=hex+JSON.stringify(o); if(mats[key]) return mats[key];
  const cc=new THREE.Color(hex).lerp(new THREE.Color('#8f8676'),0.16);
  return mats[key]=new THREE.MeshStandardMaterial(Object.assign({color:cc,roughness:0.84,metalness:0,bumpMap:bump,bumpScale:0.04},o)); }
const noise=(x,y,z)=>Math.sin(x*3.1+Math.sin(z*2.3))*Math.cos(y*2.7+Math.sin(x*1.9))+0.5*Math.sin(z*5.3+y*4.1);
function lump(geo,amp=0.025,f=1.6){ geo.computeBoundingBox(); const c=new THREE.Vector3(); geo.boundingBox.getCenter(c);
  const p=geo.attributes.position, v=new THREE.Vector3(), d=new THREE.Vector3();
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); d.copy(v).sub(c); const L=d.length(); if(L<1e-6) continue; d.multiplyScalar(1/L);
    v.addScaledVector(d,amp*noise(v.x*f,v.y*f,v.z*f)); p.setXYZ(i,v.x,v.y,v.z); }
  geo.computeVertexNormals(); return geo; }
function rbox(w,h,d,r=0.08,seg=6){ const g=new THREE.BoxGeometry(w,h,d,seg,seg,seg), p=g.attributes.position, v=new THREE.Vector3(), q=new THREE.Vector3();
  r=Math.min(r,w/2-1e-3,h/2-1e-3,d/2-1e-3);
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); q.set(THREE.MathUtils.clamp(v.x,-w/2+r,w/2-r),THREE.MathUtils.clamp(v.y,-h/2+r,h/2-r),THREE.MathUtils.clamp(v.z,-d/2+r,d/2-r));
    const dd=v.clone().sub(q); if(dd.lengthSq()>0){ dd.setLength(r); v.copy(q).add(dd); } p.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals(); return lump(g,Math.min(w,h,d)*0.025,2.2); }
function M(geo,hex,o){ const m=new THREE.Mesh(geo,hex&&hex.isMaterial?hex:clay(hex,o)); m.castShadow=true; m.receiveShadow=true; return m; }
function at(m,x,y,z,ry=0){ m.position.set(x,y,z); m.rotation.y=ry; return m; }
const sphere=(r,s=24)=>lump(new THREE.SphereGeometry(r,s,Math.round(s*0.75)),r*0.05,2.5/r);
const cyl=(r1,r2,h,s=16)=>lump(new THREE.CylinderGeometry(r1,r2,h,s,3),Math.min(r1,r2,h)*0.04+0.004,3);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

/* people: adult proportions, coats, hair, eyes, hands */
const SKIN=["#8D5524","#C68B59","#5C3A1E","#E0AC69","#A86B3C","#F1C27D","#6B4226","#D19A66"];
const HAIR=["#2B1B12","#3A2A1E","#121212","#6B4A2A","#9A9A9A","#4A2E1A","#D8D4CC"];
function person(o={}){ const g=new THREE.Group(), s=o.scale||1;
  const sk=o.skin||"#C68B59", sh=o.shirt||"#3F6E9E", pa=o.pants||"#3A3A48", hc=o.hair||"#2B1B12", sit=!!o.sit;
  // legs + shoes
  [-0.09,0.09].forEach(x=>{
    if(sit){ const th=M(rbox(0.15,0.15,0.44,0.06,4),pa); th.position.set(x,0.56,0.15); g.add(th);
      const sn=M(rbox(0.14,0.5,0.15,0.06,4),pa); sn.position.set(x,0.29,0.36); g.add(sn);
      const sho=M(rbox(0.15,0.08,0.24,0.04,3),o.shoes||"#2A211C"); sho.position.set(x,0.04,0.42); g.add(sho); }
    else { const lg=M(rbox(0.15,0.46,0.16,0.06,4),pa); lg.position.set(x,0.27,0); lg.rotation.x=(o.stride||0)*(x>0?1:-1); g.add(lg);
      const sho=M(rbox(0.15,0.08,0.25,0.04,3),o.shoes||"#2A211C"); sho.position.set(x,0.04,0.04+(o.stride||0)*(x>0?0.18:-0.18)); g.add(sho); } });
  const by=sit?0.62:0.5;
  const b=M(sphere(1,22),sh); b.scale.set(0.27,0.36,0.21); b.position.y=by+0.2; g.add(b);
  if(o.coat){ const c=M(lump(new THREE.CylinderGeometry(0.24,0.31,0.5,20,2),0.01,6),o.coat); c.position.y=by+0.08; g.add(c); }
  if(o.scarf){ const sc=M(new THREE.TorusGeometry(0.15,0.05,8,18),o.scarf); sc.rotation.x=Math.PI/2; sc.position.y=by+0.5; g.add(sc); }
  // arms
  const arms=o.arms||[0.2,0.2];
  [-1,1].forEach((sd,i)=>{ const a=M(sphere(1,14),o.coat||sh); a.scale.set(0.075,0.25,0.075);
    const ang=arms[i]; const pivot=new THREE.Group(); pivot.position.set(sd*0.28,by+0.42,0); g.add(pivot);
    a.position.set(0,-0.22,0); pivot.add(a); const h=M(sphere(0.06,10),sk); h.position.set(0,-0.47,0); pivot.add(h);
    pivot.rotation.z=sd*(typeof ang==='number'?ang:ang[0]); if(Array.isArray(ang)) pivot.rotation.x=-ang[1]; });
  // neck, head
  const nk=M(cyl(0.07,0.08,0.1,10),sk); nk.position.y=by+0.58; g.add(nk);
  const hd=M(sphere(0.2,24),sk); hd.position.y=by+0.78; hd.scale.set(1,1.08,0.98); g.add(hd);
  [-1,1].forEach(sd=>{ const ear=M(sphere(0.045,8),sk); ear.position.set(sd*0.2,by+0.77,0); g.add(ear); });
  const style=o.hstyle||'short';
  if(style==='bald'){ const r=M(lump(new THREE.TorusGeometry(0.17,0.045,8,20,Math.PI*1.2),0.005,8),hc); r.rotation.set(Math.PI/2,0,Math.PI*0.9); r.position.set(0,by+0.8,-0.02); g.add(r); }
  else { const hr=M(lump(new THREE.SphereGeometry(0.215,22,12,0,Math.PI*2,0,Math.PI/2.1),0.012,9),hc); hr.position.y=by+0.8; hr.rotation.x=-0.3; g.add(hr); }
  if(style==='long'||style==='braid'){ const bk=M(rbox(0.36,0.42,0.12,0.06,4),hc); bk.position.set(0,by+0.62,-0.14); g.add(bk);
    if(style==='braid'){ for(let k=0;k<5;k++){ const bb=M(sphere(0.05,10),hc); bb.position.set(0.12,by+0.62-k*0.09,-0.1); g.add(bb);} } }
  if(o.hat){ const hat=M(cyl(0.17,0.19,0.16,20),o.hat); hat.position.y=by+0.98; g.add(hat); const br=M(cyl(0.32,0.32,0.035,24),o.hat); br.position.y=by+0.91; g.add(br); }
  if(o.cap){ const cp=M(lump(new THREE.SphereGeometry(0.22,20,10,0,Math.PI*2,0,Math.PI/2),0.006,8),o.cap); cp.position.y=by+0.84; g.add(cp);
    const bil=M(rbox(0.26,0.03,0.18,0.012,3),o.cap); bil.position.set(0,by+0.86,0.2); g.add(bil); }
  [-0.07,0.07].forEach(x=>{ const e=new THREE.Mesh(new THREE.SphereGeometry(0.026,8,6),clay("#111111",{roughness:0.3})); e.position.set(x,by+0.81,0.18); g.add(e); });
  const no=M(sphere(0.035,8),sk); no.position.set(0,by+0.76,0.2); g.add(no);
  if(o.glasses){ [-0.07,0.07].forEach(x=>{ const r=new THREE.Mesh(new THREE.TorusGeometry(0.045,0.009,6,16),clay("#333",{roughness:0.4})); r.position.set(x,by+0.81,0.195); g.add(r); }); }
  if(o.beard){ const bd=M(lump(new THREE.SphereGeometry(0.15,14,10,0,Math.PI*2,Math.PI/2,Math.PI/2),0.01,9),o.beard); bd.position.set(0,by+0.74,0.06); bd.scale.set(1,0.9,1); g.add(bd); }
  if(o.pack){ const pk=M(rbox(0.32,0.38,0.16,0.06,4),o.pack); pk.position.set(0,by+0.25,-0.24); g.add(pk); }
  g.scale.setScalar(s); return g; }
function tree(x,z,h=2,col="#5F7A44"){ const g=new THREE.Group(); CUR.add(g);
  const tr=M(cyl(0.09*h/2,0.15*h/2,h*0.6,10),"#6B4A2A"); tr.position.y=h*0.3; g.add(tr);
  [[0,0.75,0,0.55],[0.32,0.62,0.1,0.4],[-0.3,0.66,-0.1,0.42],[0.05,0.92,0.15,0.38],[-0.1,0.6,0.3,0.36]].forEach(([dx,dy,dz,r])=>{ const c=M(sphere(r*h/2,18),col); c.position.set(dx*h/2,dy*h,dz*h/2); g.add(c); });
  g.position.set(x,0,z); return g; }
function sign(lines,o={}){ const w=o.w||1.6,h=o.h||0.6, g=new THREE.Group();
  g.add(M(rbox(w,h,0.1,0.04,4),o.bg||"#F4ECDD"));
  const c=document.createElement('canvas'); c.width=512; c.height=Math.round(512*h/w); const x=c.getContext('2d');
  x.fillStyle=o.fg||"#2B2420"; x.textAlign='center'; x.textBaseline='middle';
  let fs=o.fs||Math.min(c.height/(lines.length+0.4),120); const setF=()=>x.font=`700 ${fs}px Arial, sans-serif`; setF();
  while(fs>12&&Math.max(...lines.map(t=>x.measureText(t).width))>470){ fs-=4; setF(); }
  lines.forEach((t,i)=>x.fillText(t,256,c.height/2+(i-(lines.length-1)/2)*fs*1.08));
  const t=new THREE.CanvasTexture(c); 
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w*0.92,h*0.84),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:0.9}));
  face.position.z=0.055; g.add(face); return g; }
function studio(cam,target,o={}){
  const scene=new THREE.Scene(); scene.background=new THREE.Color(o.bg||"#EDE3D3");
  scene.add(new THREE.HemisphereLight(0xfff8ee,0x9C8E78,0.42));
  const key=new THREE.DirectionalLight(0xffeedd,0.82); key.position.set(5,10,7); key.castShadow=true;
  key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40}); key.shadow.bias=-0.0006; key.shadow.radius=5;
  scene.add(key); const fill=new THREE.DirectionalLight(0xd8e4ff,0.32); fill.position.set(-6,4,-3); scene.add(fill);
  const rimL=new THREE.DirectionalLight(0xffe2c0,0.25); rimL.position.set(-2,5,-8); scene.add(rimL);
  const root=new THREE.Group(); scene.add(root); CUR=root;
  const R=o.plinth||6.2;
  const plinth=M(lump(new THREE.CylinderGeometry(R,R+0.2,0.5,80,2),0.04,1.2),o.top||"#E4D6BE"); plinth.position.y=-0.25; root.add(plinth);
  const rim=M(new THREE.TorusGeometry(R+0.1,0.09,8,96),o.rim||"#B58B5A"); rim.rotation.x=Math.PI/2; rim.position.y=-0.02; root.add(rim);
  const camera=new THREE.PerspectiveCamera(o.fov||32,W/H,0.1,100); camera.position.set(...cam); camera.lookAt(V(...target));
  return {scene,root,camera}; }
const ground=(R,col,r=5.9)=>{ const g=M(lump(new THREE.CylinderGeometry(r,r,0.12,72,1),0.05,1.1),col); g.position.y=0.04; R.add(g); return g; };
function river(R,pts,r=0.45,col="#4F7F9E"){ const cu=new THREE.CatmullRomCurve3(pts); const geo=lump(new THREE.TubeGeometry(cu,120,r,14),r*0.08,2); const m=M(geo,new THREE.MeshStandardMaterial({color:col,roughness:0.22,metalness:0.05,bumpMap:bump,bumpScale:0.02})); m.scale.y=0.18; m.position.y=0.08; R.add(m); return m; }
function stone(R,x,z,s=0.2,col="#8C857A"){ const m=M(sphere(s,12),col); m.scale.y=0.6; at(m,x,s*0.4,z); R.add(m); return m; }
function fire(R,x,z){ for(let i=0;i<9;i++){ const a=i/9*Math.PI*2; stone(R,x+Math.cos(a)*0.42,z+Math.sin(a)*0.42,0.13,["#7E776C","#948B7E","#6E675D"][i%3]); }
  for(let i=0;i<4;i++){ const lg=M(cyl(0.05,0.06,0.6,8),"#5A3B22"); lg.rotation.z=Math.PI/2; lg.rotation.y=i*Math.PI/4; lg.position.set(x,0.12,z); R.add(lg); }
  [[0,0.42,0.17,"#E0602C"],[0.08,0.32,0.11,"#F29A35"],[-0.08,0.3,0.1,"#F29A35"],[0,0.24,0.07,"#FFD36B"]].forEach(([dx,h,r,c])=>{ const f=M(lump(new THREE.ConeGeometry(r,h,14,3),0.01,8),c,{emissive:c,emissiveIntensity:0.55,roughness:0.6}); f.position.set(x+dx,0.16+h/2,z); f.castShadow=false; R.add(f); });
  const pl=new THREE.PointLight(0xffa050,0.9,4); pl.position.set(x,0.7,z); R.add(pl); }
function house(R,x,z,w,d,hgt,wall,roof,ry=0){ const g=new THREE.Group();
  g.add(at(M(rbox(w,hgt,d,0.06,4),wall),0,hgt/2,0));
  const sh=new THREE.Shape(); sh.moveTo(-w/2-0.12,0); sh.lineTo(0,hgt*0.55); sh.lineTo(w/2+0.12,0); sh.lineTo(-w/2-0.12,0);
  const rg=lump(new THREE.ExtrudeGeometry(sh,{depth:d+0.2,bevelEnabled:true,bevelSize:0.03,bevelThickness:0.03,bevelSegments:2}),0.01,4); rg.translate(0,0,-(d+0.2)/2);
  g.add(at(M(rg,roof),0,hgt,0)); g.position.set(x,0,z); g.rotation.y=ry; R.add(g); return g; }
function book(col,w=0.5,h=0.08,d=0.36){ const g=new THREE.Group(); g.add(M(rbox(w,h,d,0.02,3),col)); const p=M(rbox(w*0.94,h*0.7,d*0.96,0.01,2),"#EFE6D2"); p.position.x=0.015; g.add(p); return g; }
function corn(R,x,z,h=1.2){ const st=M(cyl(0.025,0.035,h,6),"#6E8A3A"); st.position.set(x,h/2,z); R.add(st);
  for(let k=0;k<4;k++){ const lf=M(sphere(1,10),"#7E9B45"); lf.scale.set(0.05,0.32,0.02); lf.position.set(x+Math.cos(k*2.1)*0.12,h*(0.3+k*0.15),z+Math.sin(k*2.1)*0.12); lf.rotation.z=Math.cos(k*2.1)*0.8; lf.rotation.x=Math.sin(k*2.1)*0.8; R.add(lf); }
  const ear=M(sphere(1,10),"#D8B24A"); ear.scale.set(0.05,0.13,0.05); ear.position.set(x+0.05,h*0.62,z); R.add(ear); }
function squash(R,x,z,s=0.22,col="#D9822B"){ const m=M(lump(new THREE.SphereGeometry(s,18,12),s*0.1,10/s),col); m.scale.y=0.7; at(m,x,s*0.6,z); R.add(m); const st=M(cyl(0.02,0.03,0.08,6),"#5E6B35"); st.position.set(x,s*1.15,z); R.add(st); }
function marker(R,x,z){ const p=M(cyl(0.06,0.06,0.9,10),"#E2862F"); p.position.set(x,0.45,z); R.add(p); const c=M(cyl(0.075,0.075,0.08,10),"#F4ECDD"); c.position.set(x,0.9,z); R.add(c); }
function fence(R,pts){ for(let i=0;i<pts.length-1;i++){ const a=V(pts[i][0],0,pts[i][1]), b=V(pts[i+1][0],0,pts[i+1][1]);
  [a,b].forEach(p=>{ const po=M(cyl(0.04,0.05,0.55,6),"#7A5A3A"); po.position.set(p.x,0.27,p.z); R.add(po); });
  const L=a.distanceTo(b); [0.22,0.42].forEach(y=>{ const r=M(rbox(L,0.04,0.04,0.015,2),"#8C6A45"); r.position.set((a.x+b.x)/2,y,(a.z+b.z)/2); r.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x); R.add(r); }); } }
function rows(R,x0,z0,n,len,ry,crop){ const g=new THREE.Group(); for(let i=0;i<n;i++){ const r=M(rbox(len,0.12,0.26,0.05,4),"#6A4A33"); r.position.set(0,0.12,i*0.42); g.add(r);
  for(let k=0;k<len/0.3;k++){ const pl=M(sphere(0.09,10),crop||"#7F9B4E"); pl.position.set(-len/2+0.15+k*0.3,0.24,i*0.42); pl.scale.y=1.3; g.add(pl);} }
  g.position.set(x0,0,z0); g.rotation.y=ry; R.add(g); return g; }

let CUR=null;
function tufts(R,n,r,avoid=[]){ for(let i=0;i<n;i++){ const a=rnd()*Math.PI*2, d=Math.sqrt(rnd())*r, x=Math.cos(a)*d, z=Math.sin(a)*d; if(avoid.some(([ax,az,ar])=>Math.hypot(x-ax,z-az)<ar)) continue;
  const k=rnd(); if(k<0.7){ const t=M(lump(new THREE.ConeGeometry(0.05,0.16+rnd()*0.12,5,2),0.01,20),["#6F8A47","#7E9850","#5E7A3E","#8FA35A"][i%4]); t.position.set(x,0.16,z); t.rotation.z=(rnd()-0.5)*0.5; R.add(t); }
  else if(k<0.85){ const f=M(sphere(0.045,8),["#E8D9A8","#D98C5F","#B98AC0","#F1E6C8"][i%4]); f.position.set(x,0.16,z); R.add(f); const st=M(cyl(0.008,0.008,0.12,4),"#6F8A47"); st.position.set(x,0.1,z); R.add(st); }
  else { stone(R,x,z,0.05+rnd()*0.06,["#9A9184","#857C70","#ABA293"][i%3]); } } }
const SC={
hero(){ const S=studio([0,7.2,12.5],[0,0.6,0],{plinth:6.4,fov:30}), R=S.root;
  ground(R,"#7F9462",6.2); tufts(R,260,5.8,[[0,1.6,1.2]]);
  // back hills
  [[-3.6,-3.4,2.2,"#A7B57A"],[0.6,-4.2,2.6,"#8FA266"],[4,-3.3,2,"#B3B884"]].forEach(([x,z,r,c])=>{ const h=M(lump(new THREE.SphereGeometry(r,32,16,0,Math.PI*2,0,Math.PI/2),0.12,1.2),c); h.scale.y=0.55; at(h,x,0.05,z); R.add(h); });
  river(R,[V(-6.2,0,1.2),V(-3.5,0,0.4),V(-1,0,1.6),V(1.5,0,0.6),V(3.8,0,1.4),V(6.2,0,0.4)],0.55);
  rows(R,2.6,-1.9,4,2.8,0.08,"#8FA34E");
  house(R,-3.4,-1.6,1.3,1.0,0.9,"#B5553A","#5A4636",0.3);
  tree(-1.4,-2.2,2.3,"#5E7A43"); tree(4.6,-1.2,1.8,"#6C8748"); tree(-5,0.2,1.6,"#728C4C"); tree(0.6,-2.8,1.9,"#56703D");
  marker(R,-2.2,3.4); marker(R,0.3,3.6); marker(R,2.8,3.4);
  const P=[{shirt:"#7A5C99",coat:"#5D4A6E",skin:SKIN[0],hair:HAIR[2],hstyle:'braid',s:1},{shirt:"#B65A3A",skin:SKIN[5],hair:HAIR[4],hstyle:'bald',beard:"#BDBDBD",glasses:1,s:1.02},
   {shirt:"#4E8F86",skin:SKIN[2],hair:HAIR[2],hstyle:'long',s:0.82},{shirt:"#9C6B3E",coat:"#6B4E33",skin:SKIN[3],hair:HAIR[3],cap:"#2F4A63",s:1},
   {shirt:"#3F6E9E",skin:SKIN[1],hair:HAIR[0],s:0.78,pack:"#B88A3C"},{shirt:"#8E4F5E",skin:SKIN[6],hair:HAIR[6],hstyle:'long',scarf:"#D9A441",s:0.98},
   {shirt:"#3E7A52",skin:SKIN[4],hair:HAIR[1],hat:"#3B3026",s:1.03},{shirt:"#D9A441",skin:SKIN[7],hair:HAIR[5],hstyle:'long',s:0.84}];
  P.forEach((o,i)=>{ const p=person(Object.assign({stride:i%2?0.25:-0.25,arms:[0.15,0.25],scale:o.s*0.95},o)); const x=-3.9+i*1.1, z=2.55+Math.sin(i*1.3)*0.25; at(p,x,0.1,z,Math.PI/2-0.25); R.add(p); });
  const ban=sign(["WALKING TOGETHER"],{w:2.0,h:0.5,bg:"#F4ECDD",fg:"#7A3B26"}); ban.position.set(-1.5,1.85,2.8); ban.rotation.y=0.12; R.add(ban);
  [-2.45,-0.55].forEach(x=>{ const pole=M(cyl(0.035,0.035,1.9,8),"#6B4A2A"); pole.position.set(x,0.95,2.82); R.add(pole); });
  return S; },
relationship(){ const S=studio([0,3.6,6.6],[0,0.8,0],{plinth:4.2,fov:30}), R=S.root;
  ground(R,"#7C9160",4.0); fire(R,0,0.3); tufts(R,160,3.8,[[0,0.3,0.8],[-1.45,0.1,0.9],[1.45,0.1,0.9]]);
  const log1=M(cyl(0.22,0.24,1.6,14),"#6E4B2C"); log1.rotation.z=Math.PI/2; log1.rotation.y=0.6; log1.position.set(-1.45,0.22,0.1); R.add(log1);
  const log2=M(cyl(0.22,0.24,1.6,14),"#6E4B2C"); log2.rotation.z=Math.PI/2; log2.rotation.y=-0.6; log2.position.set(1.45,0.22,0.1); R.add(log2);
  const a=person({sit:1,shirt:"#7A5C99",coat:"#5B4B3B",skin:SKIN[0],hair:HAIR[2],hstyle:'braid',arms:[[0.3,0.9],[0.3,0.9]]}); at(a,-1.45,0.03,0.1,Math.PI/2-0.6+0.1); R.add(a);
  const b=person({sit:1,shirt:"#3F6E9E",skin:SKIN[5],hair:HAIR[4],hstyle:'bald',glasses:1,beard:"#BDBDBD",arms:[[0.3,0.9],[0.25,0.7]]}); at(b,1.45,0.03,0.1,-Math.PI/2+0.6-0.1); R.add(b);
  // mugs
  [[-0.95,0.75],[0.95,0.75]].forEach(([x,z])=>{ const m=M(cyl(0.07,0.06,0.14,12),"#C9B79A"); m.position.set(x,0.12,z); R.add(m); });
  tree(-2.6,-2.0,2.4,"#5E7A43"); tree(2.4,-2.3,2.0,"#6C8748");
  stone(R,2.6,1.6,0.3); stone(R,-2.8,1.2,0.22);
  return S; },
withheld(){ const S=studio([0.6,3.5,6.4],[-0.5,1.0,-0.6],{plinth:4.2,fov:34,top:"#B9A88A"}), R=S.root;
  // desk
  const top=M(rbox(3.6,0.14,1.8,0.04,4),"#7A5232"); top.position.set(0,1.0,0); R.add(top);
  [[-1.6,-0.7],[1.6,-0.7],[-1.6,0.7],[1.6,0.7]].forEach(([x,z])=>{ const l=M(rbox(0.14,1.0,0.14,0.03,3),"#5E3E26"); l.position.set(x,0.5,z); R.add(l); });
  // chest with strap and lock
  const ch=M(rbox(1.3,0.7,0.8,0.08,5),"#8A4A30"); ch.position.set(0.1,1.42,-0.1); R.add(ch);
  const lid=M(rbox(1.34,0.12,0.84,0.05,4),"#723B25"); lid.position.set(0.1,1.8,-0.1); R.add(lid);
  [-0.35,0.55].forEach(x=>{ const st=M(rbox(0.12,0.86,0.86,0.02,3),"#3A2A20"); st.position.set(x,1.47,-0.1); R.add(st); });
  const lk=M(rbox(0.22,0.26,0.08,0.03,3),"#C49A3C",{metalness:0.4,roughness:0.45}); lk.position.set(0.1,1.5,0.32); R.add(lk);
  const sh=M(new THREE.TorusGeometry(0.08,0.025,8,16,Math.PI),"#C49A3C",{metalness:0.4,roughness:0.45}); sh.position.set(0.1,1.63,0.32); R.add(sh);
  // closed ledgers tied
  const st=new THREE.Group(); ["#2F4A63","#6B2E2A","#3E5A3A","#5A4636"].forEach((c,i)=>{ const b=book(c,0.6,0.09,0.44); b.position.y=i*0.095; b.rotation.y=(i%2?0.06:-0.05); st.add(b); });
  const tie=M(new THREE.TorusGeometry(0.27,0.015,6,24),"#C9B79A"); tie.rotation.y=Math.PI/2; tie.scale.set(1,0.7,1); tie.position.y=0.17; st.add(tie);
  st.position.set(-1.15,1.12,0.2); st.rotation.y=0.25; R.add(st);
  const open=book("#5A4636",0.7,0.05,0.5); open.position.set(1.2,1.1,0.35); open.rotation.y=-0.3; R.add(open);
  const pen=M(cyl(0.015,0.015,0.4,6),"#222"); pen.rotation.z=Math.PI/2; pen.rotation.y=0.6; pen.position.set(1.25,1.15,0.6); R.add(pen);
  // school building behind, small
  const SG=new THREE.Group(); CUR=SG; house(SG,0,0,2.4,1.0,1.3,"#A44E35","#4E3E33",0); const bell=M(rbox(0.36,0.5,0.36,0.04,3),"#E4D6BE"); bell.position.set(0,2.25,0); SG.add(bell);
  for(let i=-2;i<=2;i++){ if(i===0) continue; const w=M(rbox(0.26,0.38,0.04,0.02,2),"#2E3A45"); w.position.set(i*0.45,0.8,0.52); SG.add(w); }
  const dr=M(rbox(0.32,0.6,0.05,0.02,2),"#3A2A20"); dr.position.set(0,0.3,0.52); SG.add(dr); SG.position.set(-2.9,0,-2.3); SG.rotation.y=0.55; SG.scale.setScalar(0.85); R.add(SG); CUR=R;
  const gr=M(lump(new THREE.CylinderGeometry(3.9,3.9,0.08,60),0.03,1.2),"#8E8A6A"); gr.position.y=0.03; R.add(gr); tufts(R,90,3.8,[[0,0,2.2],[-2.9,-2.3,1.6]]);
  const ch2=M(new THREE.TorusGeometry(0.5,0.02,6,40),"#7D8790",{metalness:0.5,roughness:0.4}); ch2.scale.set(1,0.6,1); ch2.position.set(0.1,1.45,-0.1); ch2.rotation.x=Math.PI/2; R.add(ch2);
  return S; },
invitation(){ const S=studio([1.6,4.2,8.0],[0,1.0,-0.3],{plinth:4.2,fov:32}), R=S.root;
  ground(R,"#7C9160",4.0); tufts(R,150,3.8,[[0.4,-1.3,1.8],[0,1.4,1.4]]);
  const hs=house(R,0.4,-1.3,3.0,2.0,1.7,"#C9B38E","#5A4636",0);
  const door=new THREE.Group(); const dp=M(rbox(0.6,1.15,0.06,0.02,3),"#6B3E26"); dp.position.set(0.3,0.58,0); door.add(dp); const kb=M(sphere(0.035,8),"#C49A3C"); kb.position.set(0.52,0.58,0.05); door.add(kb);
  door.position.set(0.1,0.04,-0.27); door.rotation.y=-1.6; R.add(door);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(0.62,1.16),new THREE.MeshBasicMaterial({color:"#FFD58A"})); glow.position.set(0.4,0.62,-0.285); R.add(glow);
  const pl=new THREE.PointLight(0xffc070,1.0,3.5); pl.position.set(0.45,0.8,0.3); R.add(pl);
  const mat=M(rbox(0.9,0.03,0.5,0.01,2),"#9C6B3E"); mat.position.set(0.45,0.06,0.15); R.add(mat);
  const host=person({shirt:"#7A3B3B",coat:"#3E5A6E",skin:SKIN[2],hair:HAIR[2],hstyle:'long',arms:[0.2,[0.9,0.5]]}); at(host,0.95,0.08,0.25,-0.6); R.add(host);
  const vis=person({shirt:"#5A6B7D",skin:SKIN[3],hair:HAIR[3],hstyle:'short',arms:[[0.15,0.4],[0.15,0.4]],scale:0.97}); at(vis,-0.6,0.08,1.4,0.5); R.add(vis);
  const hat=M(cyl(0.17,0.19,0.14,16),"#4A3A2A"); hat.position.set(-0.47,0.55,1.62); R.add(hat);
  // path stones
  [[0.2,0.8],[-0.1,1.4],[-0.4,2.0],[-0.7,2.6]].forEach(([x,z])=>stone(R,x,z,0.2,"#B3A894"));
  tree(-2.5,-1.0,2.2,"#5E7A43"); tree(2.6,0.5,1.7,"#6C8748");
  [[-1.4,0.4],[-1.7,-0.2],[2.0,1.4]].forEach(([x,z])=>{ const b=M(sphere(0.3,14),"#6F8A4B"); b.scale.y=0.7; at(b,x,0.2,z); R.add(b); });
  return S; },
work(){ const S=studio([0,5.0,8.2],[0,0.8,0],{plinth:4.2,fov:32}), R=S.root;
  ground(R,"#748A58",4.0); tufts(R,90,3.8,[[-0.9,-1.4,1.6],[0,1.2,1.6],[-2.1,0.4,1.4]]);
  rows(R,-0.9,-1.9,3,2.6,0,"#7F9B4E");
  for(let i=0;i<5;i++) corn(R,1.6+(i%2)*0.35,-1.8+i*0.4,1.3+rnd()*0.3);
  // frame of house being rebuilt
  const F=new THREE.Group(); const pst=(x,z,h)=>{ const p=M(rbox(0.1,h,0.1,0.02,2),"#C7A574"); p.position.set(x,h/2,z); F.add(p); };
  [[-1,-0.6],[1,-0.6],[-1,0.6],[1,0.6],[0,-0.6],[0,0.6]].forEach(([x,z])=>pst(x,z,1.4));
  [[-0.6],[0.6]].forEach(([z])=>{ const b=M(rbox(2.1,0.1,0.1,0.02,2),"#C7A574"); b.position.set(0,1.42,z); F.add(b); });
  [-1,0,1].forEach(x=>{ const b=M(rbox(0.1,0.1,1.3,0.02,2),"#C7A574"); b.position.set(x,1.42,0); F.add(b); });
  F.position.set(-2.1,0.08,0.4); F.rotation.y=0.35; R.add(F);
  const w=person({shirt:"#9C6B3E",pants:"#3A4A5A",skin:SKIN[4],hair:HAIR[0],cap:"#7A3B26",arms:[[0.3,0.9],[0.5,0.7]]}); at(w,0.2,0.08,0.9,-0.3); R.add(w);
  const shovel=new THREE.Group(); const sh=M(cyl(0.03,0.03,1.3,8),"#8C6A45"); sh.position.y=0.65; shovel.add(sh); const bl=M(rbox(0.24,0.3,0.03,0.02,3),"#7D8790",{metalness:0.3,roughness:0.5}); bl.position.y=0.05; shovel.add(bl);
  shovel.position.set(0.55,0.08,1.3); shovel.rotation.z=-0.35; shovel.rotation.x=0.2; R.add(shovel);
  const y=person({shirt:"#3E7A52",skin:SKIN[1],hair:HAIR[1],hstyle:'long',arms:[[0.2,1.0],[0.2,1.0]],scale:0.8}); at(y,1.4,0.08,1.0,-0.6); R.add(y);
  const bas=M(lump(new THREE.CylinderGeometry(0.42,0.32,0.36,20,3,true),0.01,5),"#B88A4A",{side:THREE.DoubleSide}); bas.position.set(1.0,0.26,1.9); R.add(bas);
  const basb=M(cyl(0.32,0.32,0.05,20),"#9C7440"); basb.position.set(1.0,0.1,1.9); R.add(basb);
  squash(R,0.9,1.85,0.18,"#D9822B"); squash(R,1.15,1.95,0.16,"#C9A33A"); squash(R,1.0,2.05,0.15,"#6F8A3B");
  const wb=new THREE.Group(); const tray=M(rbox(0.8,0.3,0.55,0.08,4),"#4E6E8E"); tray.position.y=0.42; wb.add(tray); const wh=M(new THREE.TorusGeometry(0.16,0.05,8,16),"#2A2A2A"); wh.position.set(0.45,0.18,0); wb.add(wh);
  [-0.2,0.2].forEach(z=>{ const h=M(cyl(0.025,0.025,0.8,6),"#7A5A3A"); h.rotation.z=Math.PI/2-0.25; h.position.set(-0.6,0.42,z); wb.add(h); });
  const dirt=M(sphere(0.26,14),"#5E4330"); dirt.scale.y=0.5; dirt.position.set(0,0.58,0); wb.add(dirt);
  wb.position.set(-0.9,0.08,1.6); wb.rotation.y=0.5; R.add(wb);
  return S; },
elders(){ const S=studio([0.4,4.0,7.6],[0,1.0,0],{plinth:4.0,fov:32}), R=S.root;
  ground(R,"#7C9160",3.8); tufts(R,160,3.6,[[0,0,1.4]]);
  const bench=new THREE.Group(); const seat=M(rbox(2.2,0.1,0.55,0.03,3),"#8C6A45"); seat.position.y=0.5; bench.add(seat); const back=M(rbox(2.2,0.5,0.08,0.03,3),"#8C6A45"); back.position.set(0,0.85,-0.25); bench.add(back);
  [-0.95,0.95].forEach(x=>{ const l=M(rbox(0.1,0.5,0.5,0.02,2),"#6B4A2A"); l.position.set(x,0.25,0); bench.add(l); });
  bench.position.set(0,0.08,-0.1); R.add(bench);
  const e=person({sit:1,shirt:"#E4D6BE",coat:"#5A4E44",skin:SKIN[5],hair:HAIR[6],hstyle:'bald',glasses:1,beard:"#D8D4CC",arms:[[0.25,0.9],[0.15,0.9]]}); at(e,-0.5,0.13,-0.1,0.25); R.add(e);
  const yg=person({sit:1,shirt:"#B65A3A",skin:SKIN[2],hair:HAIR[2],hstyle:'braid',arms:[[0.25,0.9],[0.25,0.9]],scale:0.84}); at(yg,0.55,0.13,-0.1,-0.35); R.add(yg);
  const jb=book("#2F4A63",0.42,0.05,0.3); jb.position.set(0.0,0.86,0.35); jb.rotation.set(-0.5,0,0); R.add(jb);
  const lan=new THREE.Group(); const lb=M(cyl(0.12,0.14,0.06,12),"#3A3A3A"); lan.add(lb); const gl=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.22,12),new THREE.MeshStandardMaterial({color:"#FFE0A0",emissive:"#FFB050",emissiveIntensity:0.9,transparent:true,opacity:0.85})); gl.position.y=0.14; lan.add(gl); const lt=M(cyl(0.05,0.13,0.08,12),"#3A3A3A"); lt.position.y=0.29; lan.add(lt);
  lan.position.set(1.45,0.11,0.5); R.add(lan); const pl=new THREE.PointLight(0xffb060,0.7,3); pl.position.set(1.45,0.5,0.5); R.add(pl);
  tree(-2.2,-1.6,2.8,"#5E7A43"); tree(2.4,-1.8,2.0,"#7A8B4A");
  for(let i=0;i<7;i++){ const lf=M(sphere(0.07,8),["#C9822B","#B5553A","#D9A441"][i%3]); lf.scale.y=0.3; at(lf,-1.8+rnd()*3.6,0.12,0.6+rnd()*1.4); R.add(lf); }
  return S; },
land(){ const S=studio([0,6.0,8.6],[0,0.4,0],{plinth:4.4,fov:32}), R=S.root;
  ground(R,"#7F9462",4.2); tufts(R,120,4.0,[[0,-2,1.8],[0,0.6,0.8]]);
  rows(R,-1.9,-2.6,5,3.0,0.0,"#C9A64E"); rows(R,1.6,-2.4,4,2.4,0.0,"#7F9B4E");
  river(R,[V(-4.4,0,0.9),V(-2,0,0.2),V(0,0,1.0),V(2,0,0.3),V(4.4,0,0.9)],0.42);
  tree(-2.9,1.9,2.4,"#5E7A43"); tree(3.1,1.9,1.9,"#6C8748");
  marker(R,-0.6,2.1); marker(R,1.2,2.2); marker(R,0.2,-0.9);
  fence(R,[[-3.8,-0.5],[-2,-0.5],[0,-0.5]]);
  const p=person({shirt:"#3E7A52",coat:"#6B4E33",skin:SKIN[6],hair:HAIR[2],hstyle:'long',arms:[0.15,0.15]}); at(p,1.9,0.08,1.7,-0.5); R.add(p);
  return S; },
march(){ const S=studio([0,5.0,9.2],[0,0.9,0],{plinth:4.6,fov:32}), R=S.root;
  ground(R,"#859866",4.4); tufts(R,200,4.2,[[0,0.9,0.9],[-1.2,-2.4,1.4]]);
  const road=M(rbox(9,0.06,1.4,0.03,4),"#B9A57E"); road.position.set(0,0.1,0.9); road.rotation.y=0.12; R.add(road);
  [-3.4,-1.2,1.0,3.2].forEach(x=>marker(R,x,-0.6));
  rows(R,-1.2,-2.8,3,4.4,0,"#C9A64E");
  const P=[{shirt:"#7A5C99",skin:SKIN[0],hair:HAIR[2],hstyle:'braid'},{shirt:"#B65A3A",skin:SKIN[5],hstyle:'bald',hair:HAIR[4],glasses:1,beard:"#BDBDBD"},{shirt:"#4E8F86",skin:SKIN[2],hair:HAIR[2],hstyle:'long',scale:0.85},{shirt:"#9C6B3E",skin:SKIN[3],hair:HAIR[3],cap:"#2F4A63",pack:"#4E6E8E"},{shirt:"#3F6E9E",skin:SKIN[6],hair:HAIR[0],hstyle:'long',scarf:"#D9A441"},{shirt:"#3E7A52",skin:SKIN[4],hair:HAIR[1],hat:"#3B3026"}];
  P.forEach((o,i)=>{ const pp=person(Object.assign({stride:i%2?0.25:-0.25,arms:[0.15,0.25],scale:(o.scale||1)},o)); at(pp,-2.8+i*1.05,0.13,0.95+(-2.8+i*1.05)*0.12*-1,Math.PI/2-0.12); R.add(pp); });
  const ban=sign(["94 MILES","DES MOINES TO FORT DODGE"],{w:1.9,h:0.6,fg:"#7A3B26"}); ban.position.set(-1.2,1.9,1.15); ban.rotation.y=0.1; R.add(ban);
  [-2.1,-0.25].forEach(x=>{ const pole=M(cyl(0.035,0.035,1.9,8),"#6B4A2A"); pole.position.set(x,1.0,1.1+(-x)*0.12); R.add(pole); });
  tree(3.8,-1.8,2.0,"#5E7A43"); tree(-3.9,-1.6,1.7,"#6C8748");
  return S; },
desk(){ const S=studio([1.6,2.9,4.4],[0,1.55,-0.4],{plinth:3.6,fov:34,bg:"#D9E1E8",top:"#CBB89A"}), R=S.root;
  const top=M(rbox(3.2,0.12,1.5,0.04,4),"#7A5232"); top.position.set(0,1.0,-0.3); R.add(top);
  [[-1.45,-0.9],[1.45,-0.9],[-1.45,0.3],[1.45,0.3]].forEach(([x,z])=>{ const l=M(rbox(0.12,1.0,0.12,0.03,3),"#5E3E26"); l.position.set(x,0.5,z); R.add(l); });
  const mon=M(rbox(2.0,1.25,0.1,0.06,4),"#3A3F46"); mon.position.set(0,2.05,-0.75); R.add(mon);
  const tex=new THREE.TextureLoader().load('deskscreen.jpg',()=>{ READY.tex=true; }); 
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(1.86,1.1),new THREE.MeshBasicMaterial({map:tex})); scr.position.set(0,2.05,-0.69); R.add(scr);
  const stn=M(rbox(0.16,0.45,0.1,0.03,3),"#3A3F46"); stn.position.set(0,1.3,-0.8); R.add(stn); const ft=M(rbox(0.6,0.05,0.35,0.02,3),"#3A3F46"); ft.position.set(0,1.08,-0.75); R.add(ft);
  const kb=M(rbox(1.0,0.05,0.3,0.02,3),"#E4D6BE"); kb.position.set(0,1.09,0.05); R.add(kb);
  const st=new THREE.Group(); ["#2F4A63","#6B2E2A","#3E5A3A"].forEach((c,i)=>{ const b=book(c,0.55,0.09,0.4); b.position.y=i*0.095; b.rotation.y=i*0.08; st.add(b); }); st.position.set(-1.15,1.1,-0.2); R.add(st);
  const mug=M(cyl(0.09,0.08,0.18,14),"#B5553A"); mug.position.set(1.2,1.15,0.0); R.add(mug);
  const lamp=new THREE.Group(); const lb=M(cyl(0.16,0.18,0.06,14),"#C49A3C"); lamp.add(lb); const arm=M(cyl(0.025,0.025,0.8,8),"#C49A3C"); arm.position.set(0,0.4,0); arm.rotation.z=0.25; lamp.add(arm); const shd=M(lump(new THREE.ConeGeometry(0.2,0.25,16,1,true),0.005,6),"#2F4A63",{side:THREE.DoubleSide}); shd.position.set(-0.12,0.82,0.05); shd.rotation.z=0.9; lamp.add(shd);
  lamp.position.set(1.25,1.08,-0.6); R.add(lamp);
  const ch=new THREE.Group(); const cs=M(rbox(0.7,0.1,0.65,0.04,3),"#4E6E8E"); cs.position.y=0.55; ch.add(cs); const cb=M(rbox(0.7,0.75,0.1,0.05,3),"#4E6E8E"); cb.position.set(0,0.95,0.3); ch.add(cb); const cp=M(cyl(0.05,0.05,0.5,8),"#3A3A3A"); cp.position.y=0.27; ch.add(cp); const cf=M(cyl(0.3,0.3,0.05,12),"#3A3A3A"); cf.position.y=0.04; ch.add(cf);
  ch.position.set(-0.15,0,0.95); R.add(ch);
  const u=person({sit:1,shirt:"#3E7A52",skin:SKIN[2],hair:HAIR[2],hstyle:'braid',arms:[[0.2,1.2],[0.2,1.2]],scale:0.92}); at(u,-0.15,0.0,0.9,Math.PI); R.add(u); const pl=new THREE.PointLight(0xffd08a,0.6,3); pl.position.set(1.0,1.8,-0.4); R.add(pl);
  return S; }
};
const READY={tex:NAME!=='desk'};
const S=SC[NAME]();
function go(){ renderer.render(S.scene,S.camera); document.title='done'; }
(function wait(){ if(READY.tex) { go(); setTimeout(go,300); } else setTimeout(wait,100); })();

import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas=document.getElementById('three')||document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=0.92;
renderer.outputColorSpace=THREE.SRGBColorSpace;

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,0.1,40000);
camera.position.set(15,8,30);
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),0.05).texture;

/* ---------- sky + sun ---------- */
scene.fog=new THREE.Fog(0xbcd2ea,120,560);
const skyU={top:{value:new THREE.Color(0x215fbb)},horiz:{value:new THREE.Color(0xb9d3ee)},bottom:{value:new THREE.Color(0xa9c2dc)},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color(0xfff4e0)}};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:skyU,
 vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 vD;uniform vec3 top,horiz,bottom,sunDir,sunCol;void main(){float h=clamp(vD.y,0.0,1.0);vec3 col=mix(horiz,top,pow(h,0.5));col=mix(bottom,col,smoothstep(-0.06,0.10,vD.y));float s=max(dot(normalize(vD),normalize(sunDir)),0.0);col+=sunCol*pow(s,1500.0)*1.6;col+=sunCol*pow(s,16.0)*0.14;gl_FragColor=vec4(col,1.0);}'});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(8000,32,16),skyMat));
const sunVec=new THREE.Vector3();
const dir=new THREE.DirectionalLight(0xfff1e0,3.3); dir.castShadow=true;
dir.shadow.mapSize.set(2048,2048); dir.shadow.bias=-0.0004; dir.shadow.normalBias=0.04;
Object.assign(dir.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:320}); scene.add(dir,dir.target);
const hemi=new THREE.HemisphereLight(0xbcd6ff,0x5a4a38,0.65); scene.add(hemi);
function setSun(elev,azi,inten,col,skyTop,skyHoriz){const phi=THREE.MathUtils.degToRad(90-elev),th=THREE.MathUtils.degToRad(azi);
  sunVec.setFromSphericalCoords(1,phi,th); skyU.sunDir.value.copy(sunVec); dir.position.copy(sunVec).multiplyScalar(150); dir.target.position.set(0,2,-2);
  if(inten!=null)dir.intensity=inten; if(col)dir.color.set(col); if(skyTop)skyU.top.value.set(skyTop); if(skyHoriz){skyU.horiz.value.set(skyHoriz);scene.fog.color.set(skyHoriz);}}
setSun(34,138,3.3,0xfff1e0);

/* ---------- textures + materials ---------- */
function woodTex(planks,l0,s0,h0){const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');const pw=c.width/planks;
  for(let i=0;i<planks;i++){const h=(h0==null?20:h0)+Math.random()*10,s=(s0==null?42:s0)+Math.random()*12,l=(l0||25)+Math.random()*9;x.fillStyle=`hsl(${h},${s}%,${l}%)`;x.fillRect(i*pw,0,pw,c.height);
   for(let g=0;g<24;g++){x.strokeStyle=`hsla(${h},${s}%,${l-10+Math.random()*20}%,.22)`;x.lineWidth=0.7;x.beginPath();const gx=i*pw+Math.random()*pw;x.moveTo(gx,0);x.bezierCurveTo(gx+(Math.random()*3-1.5),170,gx+(Math.random()*3-1.5),340,gx,512);x.stroke();}
   x.fillStyle='rgba(0,0,0,.4)';x.fillRect(i*pw,0,1.4,c.height);x.fillStyle='rgba(255,238,214,.05)';x.fillRect(i*pw+1.4,0,1,c.height);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function noiseTex(base,amt,sz){const c=document.createElement('canvas');c.width=c.height=sz||128;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,c.width,c.height);
  for(let i=0;i<c.width*c.height*0.5;i++){const a=(Math.random()*2-1)*amt;x.fillStyle=`rgba(${a>0?255:0},${a>0?255:0},${a>0?255:0},${Math.abs(a)/255})`;x.fillRect(Math.random()*c.width,Math.random()*c.height,1,1);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;}
const M={
  wood:new THREE.MeshStandardMaterial({map:woodTex(10,24),roughness:0.6,envMapIntensity:0.7}),
  render:new THREE.MeshStandardMaterial({color:0xe9e7e1,roughness:0.85,envMapIntensity:0.5,map:noiseTex('#e9e7e1',26)}),
  glass:new THREE.MeshStandardMaterial({color:0x18242e,roughness:0.05,metalness:0.25,envMapIntensity:1.7}),
  frame:new THREE.MeshStandardMaterial({color:0x111417,roughness:0.45,metalness:0.35}),
  roof:new THREE.MeshStandardMaterial({color:0x202327,roughness:0.92}),
  concrete:new THREE.MeshStandardMaterial({color:0xa3a29d,roughness:0.96,map:noiseTex('#a3a29d',22)}),
  deck:new THREE.MeshStandardMaterial({map:woodTex(14,30),roughness:0.7}),
  grass:new THREE.MeshStandardMaterial({color:0x4a7a36,roughness:1,map:noiseTex('#4a7a36',46,256)}),
  paving:new THREE.MeshStandardMaterial({color:0xb9b4ab,roughness:0.9,map:noiseTex('#b9b4ab',18)}),
  asphalt:new THREE.MeshStandardMaterial({color:0x3a3c40,roughness:0.95}),
  leaf:new THREE.MeshStandardMaterial({color:0x35702f,roughness:0.95}),
  trunk:new THREE.MeshStandardMaterial({color:0x4d3b2a,roughness:0.9}),
  pv:new THREE.MeshStandardMaterial({color:0x0c1626,roughness:0.25,metalness:0.4,envMapIntensity:1.2}),
  blueprint:new THREE.MeshBasicMaterial({color:0x39e0a6,transparent:true,opacity:0.0,toneMapped:false}),
};
M.grass.map.repeat.set(10,10); M.paving.map.repeat.set(6,6);
M.wood.map.repeat.set(9,1.4); M.wood.bumpMap=M.wood.map; M.wood.bumpScale=2.4;
M.deck.bumpMap=M.deck.map; M.deck.bumpScale=1.4;

function box(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}

/* ---------- static site ---------- */
scene.add(Object.assign(box(400,0.1,400,M.grass,0,-0.05,0),{receiveShadow:true}));
scene.add(box(70,0.12,5,M.asphalt,0,0.02,18));
scene.add(box(3.4,0.13,9,M.paving,-1.6,0.03,11));
function neighbour(x,z,w,d,h){const g=new THREE.Group();g.add(box(w,h,d,M.render,0,h/2,0));g.add(box(w+0.25,0.35,d+0.25,M.roof,0,h+0.1,0));g.position.set(x,0,z);g.rotation.y=(Math.random()-0.5)*0.4;return g;}
[[-22,20,9,8,5],[23,22,8,9,5.5],[-24,-7,8,7,5],[25,-12,8,8,5],[-25,30,9,8,5.2]].forEach(n=>scene.add(neighbour(...n)));
function treeMesh(s,kind){const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.11*s,0.2*s,2.1*s,6),M.trunk);trunk.position.y=1.05*s;trunk.castShadow=true;g.add(trunk);
  const lc=new THREE.Color().setHSL(0.26+Math.random()*0.07,0.4+Math.random()*0.12,0.26+Math.random()*0.07);
  const lm=new THREE.MeshStandardMaterial({color:lc,roughness:0.95,flatShading:true});
  if(kind==='conifer'){for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.ConeGeometry((1.15-i*0.22)*s,1.6*s,7),lm);c.position.y=(1.9+i*0.95)*s;c.castShadow=true;g.add(c);}}
  else{const P=[[0,2.6,0,1.05],[0.55,2.35,0.35,0.72],[-0.5,2.45,-0.3,0.76],[0.3,3.05,-0.4,0.66],[-0.35,2.95,0.42,0.7],[0,3.45,0,0.6]];
    P.forEach(p=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(p[3]*s,1),lm);m.position.set(p[0]*s,p[1]*s,p[2]*s);m.scale.set(1,0.92,1);m.castShadow=true;g.add(m);});}
  g.rotation.y=Math.random()*6.28;return g;}
[[-9,32,1.4,'d'],[10,30,1.3,'conifer'],[-12,-20,1.5,'d'],[13,-26,1.4,'conifer'],[-14,5,1.2,'d']].forEach(([x,z,s,k])=>{const t=treeMesh(s,k);t.position.set(x,0,z);scene.add(t);});
// soft clouds
function cloudTex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,6,64,64,64);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const cloudMat=new THREE.SpriteMaterial({map:cloudTex(),transparent:true,opacity:0.85,depthWrite:false,fog:false});
const clouds=new THREE.Group(); scene.add(clouds);
function cloudCluster(x,y,z,s){for(let i=0;i<5;i++){const sp=new THREE.Sprite(cloudMat);sp.position.set(x+(Math.random()-.5)*s,y+(Math.random()-.5)*s*0.25,z+(Math.random()-.5)*s*0.5);const r=s*(0.5+Math.random()*0.5);sp.scale.set(r,r*0.55,1);clouds.add(sp);}}
[[-70,70,-150,60],[90,88,-200,80],[-20,95,-260,70],[140,78,-120,55],[30,105,-330,90]].forEach(c=>cloudCluster(...c));
// boundary hedge (defines the plot)
const hedgeMat=new THREE.MeshStandardMaterial({color:0x2f5a2a,roughness:1,flatShading:true,map:noiseTex('#2f5a2a',34)});
function hedge(x,z,len,rot){const h=new THREE.Mesh(new THREE.BoxGeometry(len,0.95,0.7),hedgeMat);h.position.set(x,0.47,z);h.rotation.y=rot;h.castShadow=h.receiveShadow=true;scene.add(h);}
hedge(-6.4,-8,46,Math.PI/2); hedge(6.4,-8,46,Math.PI/2); hedge(3.7,14.2,5.0,0);

/* ====================================================================
   HOUSE — phased build.  add(mesh, phase, grow?)
   ==================================================================== */
const house=new THREE.Group(); scene.add(house);
const built=[]; // {mesh, phase, grow, baseY, h}
function add(mesh,phase,grow){
  mesh.visible=false; mesh.userData.appear=0;
  const bb=new THREE.Box3().setFromObject(mesh); const h=bb.max.y-bb.min.y;
  built.push({mesh,phase,grow:!!grow,baseY:bb.min.y,h,cy:mesh.position.y});
  house.add(mesh); return mesh;
}
const EGw=9.42,EGd=9.42,OGw=6.17,hEG=3.0,hOG=2.6;
const yEGtop=hEG, ySlab=hEG+0.22, yOGtop=ySlab+hOG, yRoof=yOGtop;
// rohbau (concrete) EG/OG — material will swap to wood at "Fassade"
const eg=box(EGw,hEG,EGd,M.concrete,0,hEG/2,0);
const og=box(OGw,hOG,EGd,M.concrete,-1.625,ySlab+hOG/2,0);
add(box(EGw+0.3,0.5,EGd+0.3,M.concrete,0,0.0,0),6,true);            // 6 Fundament
add(box(EGw+0.1,0.3,EGd+0.1,M.concrete,0,-0.9,0),7);                // 7 Keller (hint below grade)
add(eg,8,true);                                                     // 8 Erdgeschoss
add(box(EGw+0.2,0.22,EGd+0.2,M.concrete,0,ySlab-0.11,0),8);         // EG slab
add(og,9,true);                                                     // 9 Obergeschoss
add(box(OGw+0.2,0.22,EGd+0.2,M.roof,-1.625,yRoof+0.11,0),10);       // 10 Flachdach
function parapetSeg(w,h,d,x,y,z){add(box(w,h,d,M.render,x,y,z),10);}
parapetSeg(OGw+0.3,0.4,0.2,-1.625,yRoof+0.4,-EGd/2-0.1);parapetSeg(OGw+0.3,0.4,0.2,-1.625,yRoof+0.4,EGd/2+0.1);
parapetSeg(0.2,0.4,EGd+0.5,-1.625-OGw/2-0.1,yRoof+0.4,0);parapetSeg(0.2,0.4,EGd+0.5,-1.625+OGw/2+0.1,yRoof+0.4,0);
add(box(EGw-OGw-0.1,0.16,EGd,M.deck,3.085,yEGtop+0.32,0),10);       // EG roof terrace
// 11 Fenster
function win(w,h,x,y,z,ry=0){const g=new THREE.Group();g.add(box(w,h,0.12,M.frame,0,0,0));const gl=new THREE.Mesh(new THREE.PlaneGeometry(w-0.18,h-0.18),M.glass);gl.position.z=0.07;g.add(gl);g.position.set(x,y,z);g.rotation.y=ry;return g;}
[win(2.0,2.5,1.4,1.45,EGd/2+0.06),win(2.6,1.4,-2.6,1.7,EGd/2+0.06),win(6.0,2.4,0.3,1.4,-EGd/2-0.06,Math.PI),
 win(3.4,1.5,-EGw/2-0.06,1.7,-1.2,-Math.PI/2),win(2.2,1.5,-3.2,ySlab+1.4,EGd/2+0.06),win(2.2,1.5,-0.4,ySlab+1.4,EGd/2+0.06),
 win(2.2,1.5,-3.2,ySlab+1.4,-EGd/2-0.06,Math.PI),win(2.2,1.5,-0.5,ySlab+1.4,-EGd/2-0.06,Math.PI)].forEach(w=>add(w,11));
add(box(1.3,2.45,0.16,M.frame,0.0,1.45,EGd/2+0.05),11);            // door
const rail=new THREE.Mesh(new THREE.PlaneGeometry(EGw-OGw-0.3,1.1),new THREE.MeshStandardMaterial({color:0x9fb8c8,roughness:0.1,transparent:true,opacity:0.32,metalness:0.1,envMapIntensity:1.5}));rail.position.set(3.1,yEGtop+0.85,EGd/2-0.1);add(rail,11); // balcony rail
// 13 WP, 14 PV
add(box(1.2,1.0,0.7,M.render,5.6,0.5,2.0),13,true);
for(let i=0;i<3;i++){const p=box(1.5,0.08,4.0,M.pv,-3.6+i*1.7,yRoof+0.32,0);p.rotation.x=-0.12;add(p,14);}
// 15 Terrasse, 16 Garten
add(box(7,0.16,5.5,M.deck,1.0,0.08,-7.6),15,true);
// terrace furniture
(function(){const woodM=new THREE.MeshStandardMaterial({color:0x6b5036,roughness:0.7}),darkM=new THREE.MeshStandardMaterial({color:0x2b2b2b,roughness:0.55,metalness:0.2});
  const g=new THREE.Group();
  g.add(box(1.5,0.07,0.85,woodM,0,0.74,0));[[-.65,-.33],[.65,-.33],[-.65,.33],[.65,.33]].forEach(([dx,dz])=>g.add(box(0.06,0.74,0.06,darkM,dx,0.37,dz)));
  [-1.15,1.15].forEach(cx=>{g.add(box(0.52,0.05,0.52,darkM,cx,0.46,0));g.add(box(0.52,0.55,0.05,darkM,cx,0.72,-0.23));[[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22]].forEach(([lx,lz])=>g.add(box(0.04,0.46,0.04,darkM,cx+lx,0.23,lz)));});
  const lounge=box(0.75,0.14,1.9,woodM,0,0.32,0);g.add(lounge);g.children[g.children.length-1].position.set(2.7,0.32,0.3);
  // planter
  g.add(box(0.5,0.5,0.5,M.concrete,-2.4,0.25,-0.5));const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(0.5,1),hedgeMat);bush.position.set(-2.4,0.8,-0.5);bush.scale.y=0.8;g.add(bush);
  g.position.set(1.6,0.16,-7.0);add(g,15);
})();
add(box(1.4,0.12,9,M.paving,2.6,0.04,-12),16);
[[6.5,-18,1.3,'d'],[-6,-26,1.5,'conifer'],[7,-40,1.4,'d'],[-7,-12,1.1,'d'],[6,-55,1.5,'conifer']].forEach(([x,z,s,k])=>{const t=treeMesh(s,k);t.position.set(x,0,z);add(t,16,true);});
// entrance light (phase 17)
const elight=new THREE.PointLight(0xffd9a0,0,9,2); elight.position.set(0.7,2.4,EGd/2+0.6); house.add(elight);

/* wireframe massing (phase 5) + blueprint footprint (phase 1-4) */
const wire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(EGw,hEG,EGd)),new THREE.LineBasicMaterial({color:0x39e0a6,transparent:true,opacity:0,toneMapped:false}));wire.position.y=hEG/2;
const wire2=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(OGw,hOG,EGd)),wire.material.clone());wire2.position.set(-1.625,ySlab+hOG/2,0);
house.add(wire,wire2);
const bp=new THREE.Mesh(new THREE.PlaneGeometry(EGw,EGd),M.blueprint);bp.rotation.x=-Math.PI/2;bp.position.y=0.06;house.add(bp);
const bpEdge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(EGw,EGd)),new THREE.LineBasicMaterial({color:0x39e0a6,transparent:true,opacity:0,toneMapped:false}));bpEdge.rotation.x=-Math.PI/2;bpEdge.position.y=0.07;house.add(bpEdge);

/* ==================== INTERIOR — nach Grundrissen (KG · EG · OG) ====================
   Orientierung:  +x = rechts/Ost (Balkon)   -x = links/West
                  +z = vorne (Eingang/Straße) -z = hinten (Garten)
   Ebenen:  KG baseY=-2.55  ·  EG baseY=0  ·  OG baseY=3.25 (x[-4.6,1.4]) */
const interior=new THREE.Group(); interior.visible=false; scene.add(interior);
const iFloorTex=woodTex(24,52,16,30); iFloorTex.repeat.set(5,5);
const iWoodF=woodTex(8,55,14,31), iWoodD=woodTex(10,45,17,28);
const iM={
  floor:new THREE.MeshStandardMaterial({map:iFloorTex,roughness:0.42,envMapIntensity:0.55}),
  screed:new THREE.MeshStandardMaterial({color:0x9b9892,roughness:0.93}),
  wall:new THREE.MeshStandardMaterial({color:0xf4f2ee,roughness:0.96,side:THREE.DoubleSide}),
  wallKG:new THREE.MeshStandardMaterial({color:0xcfccc6,roughness:0.97,side:THREE.DoubleSide}),
  ceil:new THREE.MeshStandardMaterial({color:0xfcfbf9,roughness:0.98}),
  sofa:new THREE.MeshStandardMaterial({color:0xc7bba6,roughness:0.97,envMapIntensity:0.25}),
  sofa2:new THREE.MeshStandardMaterial({color:0xbcae93,roughness:0.98,envMapIntensity:0.2}),
  woodF:new THREE.MeshStandardMaterial({map:iWoodF,roughness:0.45,envMapIntensity:0.5}),
  woodD:new THREE.MeshStandardMaterial({map:iWoodD,color:0xae8a5f,roughness:0.5,envMapIntensity:0.4}),
  dark:new THREE.MeshStandardMaterial({color:0x26282b,roughness:0.5,metalness:0.3}),
  counter:new THREE.MeshStandardMaterial({color:0x2f3337,roughness:0.42,metalness:0.18}),
  stone:new THREE.MeshStandardMaterial({color:0xeae7e0,roughness:0.5,envMapIntensity:0.35}),
  bed:new THREE.MeshStandardMaterial({color:0xeae5da,roughness:0.92}),
  duvet:new THREE.MeshStandardMaterial({color:0xd6d0c3,roughness:0.94}),
  accent:new THREE.MeshStandardMaterial({color:0xc06a4d,roughness:0.86}),
  accent2:new THREE.MeshStandardMaterial({color:0x5b6b58,roughness:0.86}),
  white:new THREE.MeshStandardMaterial({color:0xf6f6f4,roughness:0.4}),
  metal:new THREE.MeshStandardMaterial({color:0x1b1d1f,roughness:0.38,metalness:0.7}),
  rug:new THREE.MeshStandardMaterial({color:0xb7b0a2,roughness:1}),
  leaf:new THREE.MeshStandardMaterial({color:0x4f7a44,roughness:0.85}),
  pot:new THREE.MeshStandardMaterial({color:0xb3aa9c,roughness:0.8}),
  lamp:new THREE.MeshStandardMaterial({color:0xfff2da,emissive:0xffcf8c,emissiveIntensity:1.7,roughness:0.5}),
  art1:new THREE.MeshStandardMaterial({color:0x39495f,roughness:0.6}),
  art2:new THREE.MeshStandardMaterial({color:0xb98a5e,roughness:0.6}),
  glassI:new THREE.MeshStandardMaterial({color:0xbcd2e0,roughness:0.05,metalness:0.1,transparent:true,opacity:0.13,side:THREE.DoubleSide,envMapIntensity:1.4}),
};
let baseY=0;
function ib(w,h,d,mat,x,y,z,r){const W=Math.max(w,0.02),H=Math.max(h,0.02),D=Math.max(d,0.02);const rr=Math.max(0.008,Math.min(r==null?0.035:r,Math.min(W,H,D)*0.48));const m=new THREE.Mesh(new RoundedBoxGeometry(W,H,D,2,rr),mat);m.position.set(x,baseY+y,z);m.castShadow=m.receiveShadow=true;interior.add(m);return m;}
function icyl(r,h,mat,x,y,z){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),mat);m.position.set(x,baseY+y,z);m.castShadow=m.receiveShadow=true;interior.add(m);return m;}
function iwall(cx,cz,len,horiz,h,mat){const ht=h||2.55,w=horiz?len:0.13,d=horiz?0.13:len;return ib(w,ht,d,mat||iM.wall,cx,ht/2,cz);}
function fl(w,d,mat,x,z){ib(w,0.05,d,mat,x,0.025,z);}                 // floor slab
function clg(w,d,x,z,h){ib(w,0.05,d,iM.ceil,x,(h||2.55),z);}          // ceiling
/* furniture & props (achsparallel; ib = rounded) */
function fRug(x,z,w,d,mat){const m=new THREE.Mesh(new RoundedBoxGeometry(w,0.024,d,1,0.012),mat||iM.rug);m.position.set(x,baseY+0.013,z);m.receiveShadow=true;interior.add(m);return m;}
function fPlant(x,z){icyl(0.16,0.32,iM.pot,x,0.16,z);const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.33,1),iM.leaf);f.position.set(x,baseY+0.74,z);f.scale.set(1,1.5,1);f.castShadow=true;interior.add(f);}
function fPend(x,y,z){ib(0.26,0.14,0.26,iM.lamp,x,y,z,0.06);ib(0.012,0.5,0.012,iM.metal,x,y+0.32,z);const pl=new THREE.PointLight(0xffe0b0,0.45,4,2);pl.position.set(x,baseY+y,z);interior.add(pl);}
function fFloorLamp(x,z){ib(0.04,1.45,0.04,iM.metal,x,0.72,z);ib(0.3,0.26,0.3,iM.lamp,x,1.5,z,0.05);}
function fArt(x,z,horiz,w,h,mat){const t=0.04;if(horiz)ib(w,h,t,mat||iM.art1,x,1.6,z,0.008);else ib(t,h,w,mat||iM.art1,x,1.6,z,0.008);}
function fBooks(x,y,z){ib(0.3,0.05,0.22,iM.accent,x,y+0.025,z,0.008);ib(0.27,0.05,0.2,iM.woodD,x+0.01,y+0.075,z,0.008);ib(0.04,0.16,0.04,iM.accent2,x+0.2,y+0.08,z);}
function fSofaU(x,z){const m=iM.sofa,c=iM.sofa2;
  ib(2.5,0.3,0.9,m,x,0.3,z+0.78,0.09);ib(0.9,0.3,2.1,m,x-1.15,0.3,z,0.09);ib(0.9,0.3,2.1,m,x+1.15,0.3,z,0.09);
  [-0.82,0,0.82].forEach(dx=>ib(0.78,0.15,0.82,c,x+dx,0.5,z+0.78,0.07));
  [-0.55,0.45].forEach(dz=>{ib(0.82,0.15,0.78,c,x-1.15,0.5,z+dz,0.07);ib(0.82,0.15,0.78,c,x+1.15,0.5,z+dz,0.07);});
  ib(2.5,0.52,0.22,m,x,0.62,z+1.18,0.09);ib(0.22,0.52,2.1,m,x-1.52,0.62,z,0.09);ib(0.22,0.52,2.1,m,x+1.52,0.62,z,0.09);
  ib(0.4,0.4,0.15,iM.accent,x-0.75,0.64,z+1.02,0.07);ib(0.4,0.4,0.15,iM.accent2,x+0.7,0.64,z+1.02,0.07);ib(0.15,0.4,0.4,iM.accent2,x-1.4,0.64,z-0.5,0.07);
  [[-1.15,1.1],[1.15,1.1],[-1.5,-0.95],[1.5,-0.95]].forEach(([dx,dz])=>ib(0.05,0.18,0.05,iM.metal,x+dx,0.09,z+dz));
  ib(1.1,0.05,0.6,iM.woodF,x,0.42,z-0.55,0.02);[[-0.45,-0.22],[0.45,-0.22],[-0.45,0.22],[0.45,0.22]].forEach(([dx,dz])=>ib(0.05,0.42,0.05,iM.metal,x+dx,0.21,z-0.55+dz));fBooks(x-0.1,0.45,z-0.55);}
function fTable(x,z,w,d){ib(w,0.05,d,iM.woodF,x,0.74,z,0.02);[[-(w/2-0.14),-(d/2-0.14)],[(w/2-0.14),-(d/2-0.14)],[-(w/2-0.14),(d/2-0.14)],[(w/2-0.14),(d/2-0.14)]].forEach(([dx,dz])=>ib(0.06,0.74,0.06,iM.metal,x+dx,0.37,z+dz));}
function fChair(x,z){ib(0.44,0.06,0.44,iM.woodF,x,0.46,z,0.03);ib(0.44,0.46,0.06,iM.woodF,x,0.71,z+0.19,0.03);[[-0.17,-0.17],[0.17,-0.17],[-0.17,0.17],[0.17,0.17]].forEach(([dx,dz])=>ib(0.04,0.46,0.04,iM.metal,x+dx,0.23,z+dz));}
function fBed(x,z,w){ib(w+0.12,0.32,2.05,iM.woodF,x,0.16,z,0.03);ib(w,0.2,1.95,iM.bed,x,0.42,z,0.06);ib(w+0.04,0.16,1.4,iM.duvet,x,0.56,z+0.25,0.06);ib(w+0.14,0.62,0.12,iM.woodF,x,0.5,z-1.0,0.03);if(w<1.4){ib(Math.min(w*0.66,0.58),0.14,0.36,iM.white,x,0.62,z-0.72,0.07);}else{ib(w*0.42,0.14,0.34,iM.white,x-w*0.22,0.62,z-0.72,0.07);ib(w*0.42,0.14,0.34,iM.white,x+w*0.22,0.62,z-0.72,0.07);}}
function fDesk(x,z){ib(1.15,0.05,0.55,iM.woodF,x,0.74,z,0.02);[[-0.5,-0.2],[0.5,-0.2],[-0.5,0.2],[0.5,0.2]].forEach(([dx,dz])=>ib(0.05,0.74,0.05,iM.metal,x+dx,0.37,z+dz));ib(0.42,0.46,0.42,iM.accent2,x+0.62,0.4,z+0.12,0.04);}
function fWardX(x,z){ib(0.6,2.05,1.3,iM.woodF,x,1.03,z,0.02);}
function fWardZ(x,z){ib(1.3,2.05,0.6,iM.woodF,x,1.03,z,0.02);}
function fNight(x,z){ib(0.45,0.42,0.4,iM.woodF,x,0.24,z,0.025);}
function fKitchen(x,z){ib(3.4,0.84,0.62,iM.counter,x,0.42,z,0.02);ib(3.42,0.05,0.64,iM.stone,x,0.87,z,0.01);ib(3.4,0.56,0.42,iM.woodF,x,2.0,z,0.02);ib(0.62,0.84,2.4,iM.counter,x-1.4,0.42,z+1.5,0.02);ib(0.64,0.05,2.42,iM.stone,x-1.4,0.87,z+1.5,0.01);ib(0.58,0.55,0.58,iM.dark,x+0.5,1.05,z,0.02);}
function fIsland(x,z){ib(1.7,0.84,0.85,iM.counter,x,0.42,z,0.02);ib(1.78,0.05,0.92,iM.stone,x,0.87,z,0.01);}
function fTVx(x,z){ib(0.05,0.82,1.45,iM.dark,x,1.5,z,0.01);ib(0.42,0.32,1.6,iM.woodF,x+0.24,0.16,z,0.02);}
function fWC(x,z){ib(0.38,0.4,0.58,iM.white,x,0.22,z,0.05);ib(0.4,0.5,0.14,iM.white,x,0.45,z-0.32,0.03);}
function fSink(x,z){ib(0.62,0.14,0.45,iM.woodF,x,0.78,z,0.02);ib(0.4,0.08,0.3,iM.white,x,0.86,z,0.03);ib(0.5,0.7,0.05,iM.white,x,0.35,z-0.2,0.02);}
function fShower(x,z){ib(1.0,0.04,1.0,iM.white,x,0.04,z,0.01);ib(1.0,2.0,0.04,iM.glassI,x,1.0,z+0.5);ib(0.04,2.0,1.0,iM.glassI,x+0.5,1.0,z);ib(0.05,0.28,0.05,iM.metal,x-0.32,1.92,z-0.32);}
function fStairsRun(x,z,dir,n,wd){for(let i=0;i<(n||13);i++)ib(wd||1.2,0.19,0.27,iM.woodF,x,0.095+i*0.19,z+dir*i*0.27,0.01);}
function fShelfX(x,z){ib(0.45,2.05,1.6,iM.woodF,x,1.03,z,0.02);for(let s=0;s<4;s++)ib(0.42,0.04,1.55,iM.dark,x,0.45+s*0.5,z,0.005);}
function fShelfZ(x,z){ib(1.6,2.05,0.45,iM.woodF,x,1.03,z,0.02);for(let s=0;s<4;s++)ib(1.55,0.04,0.42,iM.dark,x,0.45+s*0.5,z,0.005);}
function fBoiler(x,z){icyl(0.42,1.7,iM.white,x,0.85,z);ib(0.75,1.15,0.4,iM.metal,x+1.0,0.57,z,0.02);ib(0.5,0.45,0.5,iM.dark,x,0.22,z+0.9,0.02);}
function fBikes(x,z){for(let b=0;b<3;b++){const bx=x+b*0.5;ib(0.05,0.65,1.0,iM.accent2,bx,0.55,z,0.02);ib(0.5,0.06,0.06,iM.dark,bx,0.32,z-0.4,0.02);ib(0.5,0.06,0.06,iM.dark,bx,0.32,z+0.4,0.02);}}

/* ---------------- KG / Untergeschoss (baseY=-2.55) ---------------- */
baseY=-2.55;
fl(9.4,9.4,iM.screed,0,0); clg(9.4,9.4,0,0,2.35);
const KGW=(cx,cz,len,h)=>iwall(cx,cz,len,h,2.3,iM.wallKG);
// zentraler Flur (Korridor x[-0.6,0.6]) + Aussenwände
KGW(-0.6,0.3,8.0,false); KGW(0.6,0.3,8.0,false);                    // Flur-Wände (mit Türlücken vorne/hinten)
KGW(-4.6,0,9.4,false); KGW(4.6,0,9.4,false); KGW(0,4.6,9.4,true); KGW(0,-4.6,9.4,true);
KGW(-2.6,-0.6,4.0,true);                                            // Fahrradraum | Abstellraum 2
KGW(2.7,-0.6,3.8,true);                                             // HWR/Treppe | Abstellraum 1
KGW(2.6,-2.6,4.0,false);                                            // HWR | Treppe
fBikes(-4.2,-2.6);                                                  // Fahrradraum (hinten-links)
fBoiler(1.4,-3.3);                                                  // HWR — Wärmepumpe/Speicher (hinten-mitte-rechts)
fStairsRun(3.6,-4.2,1,11,1.4);                                      // Treppe runter (hinten-rechts)
fShelfZ(-3.0,4.35); fShelfX(-4.35,2.4);                             // Abstellraum 2 (vorne-links)
fShelfX(4.35,3.0); fShelfZ(2.6,4.35);                              // Abstellraum 1 (vorne-rechts)

/* ---------------- EG / Erdgeschoss (baseY=0) ---------------- */
baseY=0;
fl(9.4,9.4,iM.floor,0,0); clg(9.4,9.4,0,0,2.58);
iwall(-4.6,0,9.4,false); iwall(4.6,0,9.4,false);                    // Aussenwände links/rechts
iwall(-2.9,4.6,3.4,true); ib(1.4,2.2,0.12,iM.woodF,2.9,1.1,4.6);    // Front: Wand links + Haustür rechts (Eingang)
ib(8.6,2.25,0.06,iM.glassI,0,1.3,-4.6);                            // Garten-Glasfront (hinten)
// Bad EG (Mitte-rechts): x[1.4,3.6] z[-1.0,2.2]
iwall(1.4,0.6,3.2,false); iwall(2.5,2.2,2.4,true); iwall(2.5,-1.0,2.4,true);
fShower(2.9,-0.3); fWC(1.9,1.6); fSink(3.1,1.7);
// Treppe hoch ins OG (hinten-rechts) + Treppe runter ins KG (vorne-mitte)
fStairsRun(3.7,-4.2,1,12,1.4);
ib(1.6,0.05,2.0,iM.dark,-0.2,0.03,3.6);                            // Treppenöffnung nach unten (vorne-mitte)
// Küche (hinten-links): L-Zeile entlang Rück- und Linkswand
fKitchen(-2.6,-4.1); fIsland(-2.4,-1.9);
// Wohnzimmer (Mitte-links): U-Sofa + TV an Linkswand
fSofaU(-2.0,1.2); fTVx(-4.5,1.2);
// EG-Deko
fRug(-2.0,0.85,2.7,2.1); fPlant(-4.15,3.9); fFloorLamp(-3.95,2.7);
fPend(-2.85,2.05,-1.9); fPend(-1.95,2.05,-1.9); fArt(-4.55,3.7,false,1.05,0.72,iM.art2);

/* ---------------- OG / Obergeschoss (baseY=3.25, x[-4.6,1.4]) ---------------- */
const ogY=3.25; baseY=ogY;
fl(6.05,9.4,iM.floor,-1.6,0); clg(6.05,9.4,-1.6,0,2.58);
iwall(-4.6,0,9.4,false); iwall(-1.6,-4.6,6.05,true); iwall(-1.6,4.6,6.05,true);   // Aussenwände
iwall(1.37,-2.6,3.8,false); iwall(1.37,2.6,3.8,false); ib(0.06,2.2,2.2,iM.glassI,1.37,1.3,0); // Ostwand + Balkontür
// Räume:  K1 hinten-links · SZ hinten-rechts · Bad Mitte-rechts · K2 vorne-rechts · Flur/Treppe vorne-links
iwall(-1.7,-3.0,3.2,false);                                         // K1 | SZ (hinten)
iwall(-1.6,-1.3,6.05,true);                                         // hinten | Flur  (Türlücke unten)
iwall(-0.2,0.0,2.7,false);                                          // Flur | Bad
iwall(-1.6,1.4,2.4,true);                                           // Flur | K2 (vorne-rechts)
iwall(-0.2,2.9,3.4,false);                                          // K2 | (Bad-Vorraum)
fBed(-3.1,-3.1,1.15); fDesk(-4.0,-1.7); fWardX(-4.35,-3.4);          // K1
fBed(-0.2,-3.2,1.9); fNight(-1.3,-4.0); fNight(0.9,-4.0); fWardZ(0.6,-4.35); // SZ (Doppelbett)
fWC(0.0,-0.4); fSink(0.9,-0.5); fShower(0.7,0.5);                    // Bad OG
fBed(-0.3,3.2,1.15); fDesk(-1.4,4.0); fWardX(1.0,3.0);              // K2
fStairsRun(-3.9,4.2,-1,12,1.4);                                    // Treppe (vorne-links, von EG)
// OG-Deko
fRug(-0.2,-2.9,2.4,2.1); fRug(-3.3,-2.7,1.5,1.7); fRug(-0.5,3.0,1.5,1.7);
fArt(-0.2,-4.52,true,1.3,0.72,iM.art1); fArt(-4.55,-3.1,false,0.7,0.9,iM.art2); fPlant(-4.2,-0.2);
// Dachterrasse Ost (Decking + Glasgeländer + Liegen) — Teil der Besichtigung
ib(3.15,0.06,9.0,iM.woodF,3.0,0.03,0,0.01);
ib(0.04,0.95,9.0,iM.glassI,4.56,0.48,0); ib(3.15,0.95,0.04,iM.glassI,3.0,0.48,-4.56); ib(3.15,0.95,0.04,iM.glassI,3.0,0.48,4.56);
ib(0.72,0.16,1.9,iM.sofa,3.5,0.3,-1.4,0.05); ib(0.72,0.16,1.9,iM.sofa,3.5,0.3,1.4,0.05); ib(0.5,0.06,0.5,iM.woodF,3.5,0.4,0,0.02); fPlant(4.1,3.9);

baseY=0;
/* interior warm lights (KG + EG + OG) */
const iLights=[];
[[-2.5,-2.55+2.0,-2.5,2.6],[2.0,-2.55+2.0,2.5,2.4],[0,-2.55+2.0,0,2.2],     // KG
 [-2.4,2.3,-2.5,3],[-1.8,2.3,1.5,3],[2.4,2.3,0.5,2.4],[2.8,2.3,3.6,2.4],    // EG
 [-3.0,ogY+2.3,-3,1.8],[-0.2,ogY+2.3,-3,1.8],[-0.3,ogY+2.3,3,1.7],[0.4,ogY+2.3,0,1.5]] // OG
 .forEach(([x,y,z,p])=>{const l=new THREE.PointLight(0xffe1ae,0,9,2);l.position.set(x,y,z);l.visible=false;interior.add(l);iLights.push([l,p]);});
function setInterior(on){ interior.visible=on; house.visible=!on; clouds.visible=!on;
  iLights.forEach(([l,p])=>{l.visible=on;l.intensity=on?p:0;});
  camera.fov=on?60:35; camera.updateProjectionMatrix();
  if(on) setSun(48,140,1.4,0xfff1de,0x9ab8e2,0xe2ecf6);
}

/* ---------- phase controller ---------- */
let phase=-1;
function applyPhase(p){
  phase=p;
  // fassade material swap
  const woodOn=p>=12; eg.material=woodOn?M.wood:M.concrete; og.material=woodOn?M.wood:M.concrete;
  // overlays
  const bpOn=(p>=1&&p<=4); bp.material.opacity=bpOn?0.18:0; bpEdge.material.opacity=bpOn?0.9:0;
  const wireOn=(p===5); wire.material.opacity=wireOn?0.9:(p>5?0:0); wire2.material.opacity=wire.material.opacity;
  elight.intensity=(p>=17)?7:0;
  built.forEach(b=>{const on=b.phase<=p && p>=6;
    if(on&&!b.mesh.visible){b.mesh.visible=true;b.mesh.userData.t0=performance.now();b.mesh.userData.dur=900;}
    if(!on){b.mesh.visible=false;b.mesh.userData.appear=0;if(b.grow){b.mesh.scale.y=1;b.mesh.position.y=b.cy;}}
  });
}
function updateGrow(now){
  built.forEach(b=>{ if(!b.mesh.visible)return; const u=b.mesh.userData; if(u.t0==null)return;
    let t=Math.min(1,(now-u.t0)/(u.dur||900)); const e=1-Math.pow(1-t,3);
    if(b.grow){ b.mesh.scale.y=Math.max(0.001,e); b.mesh.position.y=b.baseY+(b.h/2)*e + (b.cy-(b.baseY+b.h/2))*1; }
    else { const s=0.6+0.4*e; b.mesh.scale.setScalar(1); b.mesh.scale.y=b.grow?b.mesh.scale.y:1; b.mesh.material&&(b.mesh.material.opacity); }
    if(t>=1)u.t0=null;
  });
}

/* ---------- camera animation ---------- */
const camFrom={p:new THREE.Vector3(),t:new THREE.Vector3()},camTo={p:new THREE.Vector3(),t:new THREE.Vector3()};
let camT0=0,camDur=0; const curTarget=new THREE.Vector3(-0.5,2.6,-1);
let camArc=1.0;
function flyCam(px,py,pz,tx,ty,tz,dur,arc){camFrom.p.copy(camera.position);camFrom.t.copy(curTarget);camTo.p.set(px,py,pz);camTo.t.set(tx,ty,tz);camT0=performance.now();camDur=(dur||2200);camArc=(arc==null?1.0:arc);idleOn=false;}
function updateCam(now){ if(camDur<=0)return; let t=Math.min(1,(now-camT0)/camDur); const e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  camera.position.lerpVectors(camFrom.p,camTo.p,e); camera.position.y+=Math.sin(t*Math.PI)*camArc; curTarget.lerpVectors(camFrom.t,camTo.t,e); camera.lookAt(curTarget); if(t>=1){camDur=0;startIdle();} }
let orbit=false,orbitA=0,orbitIntro=0,orbitR0=23,orbitH0=6.5;
function updateOrbit(now,dt){ if(!orbit)return; orbitA+=dt*0.085; let k=Math.min(1,(now-orbitIntro)/2600); k=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; const r=orbitR0+(23-orbitR0)*k,h=orbitH0+(6.5-orbitH0)*k; camera.position.set(Math.cos(orbitA)*r,h,Math.sin(orbitA)*r-2); curTarget.set(0,3.4,-1); camera.lookAt(curTarget); }
/* idle "living camera": gentle parallax drift after a move settles (turntable feel) */
let idleOn=false,idleT0=0,idleScale=1; const idleBaseP=new THREE.Vector3(),idleBaseT=new THREE.Vector3(),_iv=new THREE.Vector3();
function startIdle(){ idleBaseP.copy(camera.position); idleBaseT.copy(curTarget); idleT0=performance.now(); idleOn=true; }
function updateIdle(now){ if(!idleOn||orbit||camDur>0)return; const t=(now-idleT0)/1000, sc=idleScale;
  _iv.copy(idleBaseP).sub(idleBaseT); const a=Math.sin(t*0.285)*0.06*sc,cs=Math.cos(a),sn=Math.sin(a);
  const x=_iv.x*cs-_iv.z*sn, z=_iv.x*sn+_iv.z*cs, dolly=1+Math.sin(t*0.21)*0.015*sc;
  camera.position.set(idleBaseT.x+x*dolly, idleBaseT.y+(_iv.y+Math.sin(t*0.24)*0.28*sc)*dolly, idleBaseT.z+z*dolly);
  curTarget.set(idleBaseT.x, idleBaseT.y+Math.sin(t*0.19)*0.05*sc, idleBaseT.z); camera.lookAt(curTarget); }

/* ---------- post ---------- */
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
let gtao=null;
try{ gtao=new GTAOPass(scene,camera,innerWidth,innerHeight); gtao.blendIntensity=1.0;
  if(gtao.updateGtaoMaterial)gtao.updateGtaoMaterial({radius:0.5,distanceExponent:1.0,thickness:1.0,scale:1.0,samples:16}); composer.addPass(gtao);
}catch(e){console.log('GTAO skipped',e.message);}
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.16,0.7,0.95);composer.addPass(bloom);
composer.addPass(new OutputPass());
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);});

let last=performance.now();
function loop(){const now=performance.now();const dt=(now-last)/1000;last=now;updateGrow(now);updateCam(now);updateOrbit(now,dt);updateIdle(now);composer.render();}
function setActive(on){last=performance.now();renderer.setAnimationLoop(on?loop:null);}

/* ---------- public API ---------- */
const STEPS=[
 {p:0,cam:[16,9,32,-0.5,3,-1],t:'Das reale Grundstück',d:'971 m² · Unter dem Berge, Niederwillingen'},
 {p:1,cam:[6,16,20,0,1,-1],t:'Vermessung & Blueprint',d:'Grundstücksgrenzen, Achsen, Baufenster'},
 {p:5,cam:[15,7,26,-0.5,3,-1],t:'Drahtgittermodell',d:'1,5 Geschosse — Vollgeschoss + Staffelgeschoss'},
 {p:6,cam:[12,4,22,0,1.5,0],t:'Fundament',d:'Stahlbeton-Bodenplatte C25/30'},
 {p:8,cam:[16,6,24,-0.5,2.2,0],t:'Erdgeschoss',d:'Tragende Wände, erste Stahlbetondecke'},
 {p:9,cam:[-15,8,24,-1,3.5,0],t:'Obergeschoss',d:'Zurückgesetztes Staffelgeschoss 6,17 × 9,42 m'},
 {p:10,cam:[14,12,22,-1,4,0],t:'Flachdach',d:'Attika, Abdichtung, Dachterrasse'},
 {p:11,cam:[10,4,20,0,2,2],t:'Fenster',d:'3-fach-Verglasung, Haustür'},
 {p:12,cam:[17,6,22,-0.5,3,-1],t:'Fassade',d:'Holzfassade auf KfW-40-Niveau'},
 {p:14,cam:[-6,16,18,-1,4,0],t:'Technik',d:'Wärmepumpe & Photovoltaik'},
 {p:16,cam:[18,5,-6,0,2.5,-10],t:'Garten & Terrasse',d:'Tiefer Garten, Terrasse, Außenanlagen'},
 {p:17,cam:[16,7,26,0,3,-1],t:'Das fertige Eigenheim',d:'Vom Grundstück zum Zuhause',sunset:true,orbit:true},
 {walk:true,cam:[3.0,1.6,3.5,0.4,1.3,-0.8],t:'Eingang'},
 {walk:true,cam:[0,-0.95,2.6,0,-1.25,-3.4],t:'Untergeschoss'},
 {walk:true,cam:[1.6,-0.85,-0.9,1.2,-1.4,-3.4],t:'Hauswirtschaftsraum'},
 {walk:true,cam:[-2.2,-0.95,-1.3,-4.3,-1.25,-2.6],t:'Lager & Fahrradraum'},
 {walk:true,cam:[0.9,1.5,3.5,-2.2,0.85,-0.8],t:'Wohnzimmer'},
 {walk:true,cam:[0.7,1.55,1.1,-2.8,0.9,-4.2],t:'Küche'},
 {walk:true,cam:[2.0,1.6,1.5,2.9,1.0,-0.4],t:'Bad'},
 {walk:true,cam:[-3.6,ogY+1.6,3.3,-1.4,ogY+1.3,-0.6],t:'Flur Obergeschoss'},
 {walk:true,cam:[1.0,ogY+1.5,-1.6,-0.7,ogY+0.9,-3.8],t:'Schlafzimmer'},
 {walk:true,cam:[-1.95,ogY+1.5,-1.6,-3.4,ogY+0.9,-3.7],t:'Kinderzimmer'},
 {walk:true,cam:[1.05,ogY+1.4,1.05,0.35,ogY+0.8,-0.45],fov:62,t:'Bad'},
 {walk:true,cam:[2.2,ogY+1.6,3.1,3.9,ogY+0.95,-2.3],fov:58,t:'Balkon'},
];
let stepIdx=0;
function goStep(i){i=Math.max(0,Math.min(STEPS.length-1,i));stepIdx=i;const s=STEPS[i];
  if(s.walk){ setInterior(true); if(s.fov){camera.fov=s.fov;camera.updateProjectionMatrix();} orbit=false; idleScale=0.35;
    renderer.toneMappingExposure=0.8; hemi.intensity=0.6; hemi.color.set(0xeaf0f6); hemi.groundColor.set(0x6b5a44);
    bloom.strength=0.22; bloom.threshold=0.9; bloom.radius=0.7; scene.fog.near=120; scene.fog.far=560;
    flyCam(...s.cam,2400,0); if(window.__onStep)window.__onStep(i,s); return; }
  setInterior(false); idleScale=1;
  orbit=false; applyPhase(s.p);
  if(s.sunset){setSun(3,148,2.8,0xffb060,0x3a2b55,0xff7a38);renderer.toneMappingExposure=1.06;hemi.intensity=0.42;hemi.color.set(0xffd9b0);hemi.groundColor.set(0x4a3526);bloom.strength=0.5;bloom.threshold=0.78;bloom.radius=0.8;scene.fog.near=30;scene.fog.far=260;}
  else {setSun(34,138,3.3,0xfff1e0,0x215fbb,0xb9d3ee);renderer.toneMappingExposure=0.92;hemi.intensity=0.65;hemi.color.set(0xbcd6ff);hemi.groundColor.set(0x5a4a38);bloom.strength=0.16;bloom.threshold=0.95;bloom.radius=0.7;scene.fog.near=120;scene.fog.far=560;}
  if(s.orbit){orbit=true;idleOn=false;const cx=camera.position.x,cz=camera.position.z+2;orbitA=Math.atan2(cz,cx);orbitR0=Math.hypot(cx,cz);orbitH0=camera.position.y;orbitIntro=performance.now();} else flyCam(...s.cam,2300,1.0);
  if(window.__onStep)window.__onStep(i,s);
}
function matchShot(phase,cam,dur){ setInterior(false); orbit=false;
  setSun(34,138,3.3,0xfff1e0,0x215fbb,0xb9d3ee); renderer.toneMappingExposure=0.92;
  hemi.intensity=0.65; hemi.color.set(0xbcd6ff); hemi.groundColor.set(0x5a4a38);
  bloom.strength=0.16; bloom.threshold=0.95; bloom.radius=0.7;
  scene.fog.near=120; scene.fog.far=560;
  applyPhase(phase);
  flyCam(cam[0],cam[1],cam[2],cam[3],cam[4],cam[5],dur||1800,0.5); }
window.ARCH={goStep,matchShot,STEPS,scene,camera,setSun,renderer,applyPhase,setActive};
if(!window.__ARCH_EMBED){
  addEventListener('keydown',e=>{if(['ArrowRight',' ','PageDown'].includes(e.key)){e.preventDefault();goStep(stepIdx+1);}else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();goStep(stepIdx-1);}else if(e.key.toLowerCase()==='f'){if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();}});
  addEventListener('click',e=>{const x=e.clientX/innerWidth;if(x>0.66)goStep(stepIdx+1);else if(x<0.3)goStep(stepIdx-1);});
  setActive(true); goStep(0);
} else { setActive(false); }
window.__ready=true;

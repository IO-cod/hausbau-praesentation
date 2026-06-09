/* ============================================================
   VOM GRUNDSTÜCK ZUM EIGENHEIM — REAL WORLD EDITION
   CesiumJS · Esri World Imagery · OpenStreetMap · real geodata
   ============================================================ */
'use strict';
const $=(s)=>document.querySelector(s);
const D=Cesium.Math.toRadians;

/* ---- target / plot (real coordinates) ---- */
const ANCHOR={lon:11.0361967,lat:50.7722021};   // Unter dem Berge 4, Niederwillingen
const PLOT={lon:11.036455,lat:50.771820};        // plot front-center (open ground S of the street)
const COSLAT=Math.cos(PLOT.lat*Math.PI/180);
const L=(e,s)=>[PLOT.lon+e/(111320*COSLAT), PLOT.lat - s/110540]; // east(+),south(+) metres -> [lon,lat]
const flat=(c)=>{const a=[];c.forEach(p=>{a.push(p[0],p[1]);});return a;};
const plotCenter={lon:PLOT.lon, lat:PLOT.lat-42/110540};

/* ============================================================ VIEWER */
Cesium.Ion.defaultAccessToken=undefined;
const esri=new Cesium.UrlTemplateImageryProvider({url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maximumLevel:19,credit:'Esri World Imagery'});
const viewer=new Cesium.Viewer('cesium',{
  baseLayer:new Cesium.ImageryLayer(esri),
  baseLayerPicker:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,
  animation:false,timeline:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,
  creditContainer:document.createElement('div'),contextOptions:{webgl:{alpha:false}}
});
const sc=viewer.scene;
sc.globe.enableLighting=false;          // toggled per stop (dramatic in space, clear on ground)
sc.globe.showGroundAtmosphere=true;
sc.skyAtmosphere.show=true;
sc.sun.show=false; sc.moon.show=false;  // kill specular glare over the ground
sc.highDynamicRange=false;
sc.fog.enabled=true; sc.fog.density=0.0002;
sc.globe.baseColor=Cesium.Color.fromCssColorString('#0b2238');
sc.screenSpaceCameraController.enableCollisionDetection=false;
viewer.clock.currentTime=Cesium.JulianDate.fromIso8601('2026-06-21T09:40:00Z'); // warm morning sun
try{sc.light=new Cesium.SunLight();}catch(e){}
// labels overlay (place names) at mid zoom
const refLayer=viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({url:'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',maximumLevel:14}));
refLayer.alpha=0.0; // toggled by stops
const baseImg=viewer.imageryLayers.get(0); baseImg.brightness=1.14; baseImg.saturation=1.16; baseImg.contrast=1.06; baseImg.gamma=1.05;

/* ============================================================ SITE (real OSM) */
let SITE=null;
const streetEnt=[];
function renderSite(site){
  SITE=site;
  site.buildings.forEach(b=>{
    if(b.ring.length<3)return;
    const near=b.d<60;
    viewer.entities.add({polygon:{
      hierarchy:Cesium.Cartesian3.fromDegreesArray(flat(b.ring)),
      height:0, extrudedHeight:(b.levels||2)*3+1.2,
      material:(near?Cesium.Color.fromCssColorString('#cad4dd'):Cesium.Color.fromCssColorString('#9aa7b4')).withAlpha(.95),
      outline:false
    }});
  });
  site.streets.filter(s=>s.name==='Unter dem Berge').forEach(s=>{
    const e=viewer.entities.add({show:false,polyline:{positions:Cesium.Cartesian3.fromDegreesArray(flat(s.line)),width:7,clampToGround:true,
      material:new Cesium.PolylineGlowMaterialProperty({glowPower:.25,color:Cesium.Color.fromCssColorString('#39E0A6')})}});
    streetEnt.push(e);
  });
}

/* ============================================================ HOUSE (georeferenced, phased) */
const EGw0=-4.71,EGw1=4.71, OGw1=1.46, fS=8.0, bS=17.42; // east extents, front/back south metres
const egTop=3.0, ogBase=3.2, ogTop=5.8, roofTop=6.1;
const HC={skizze:[],wire:[],rohbau:[],shell:[],windows:[],dach:[],technik:[],garten:[],final:[]};
let eg,og;
function addPoly(group,coords,base,top,color,extra){const e=viewer.entities.add(Object.assign({show:false,polygon:Object.assign({hierarchy:Cesium.Cartesian3.fromDegreesArray(flat(coords)),height:base,extrudedHeight:top,material:(typeof color==='string'?Cesium.Color.fromCssColorString(color):color)},extra||{})}));HC[group].push(e);return e;}
function addBand(group,coords,sill,head,color){const f=Cesium.Cartesian3.fromDegreesArray(flat(coords.concat([coords[0]])));const e=viewer.entities.add({show:false,wall:{positions:f,minimumHeights:new Array(coords.length+1).fill(sill),maximumHeights:new Array(coords.length+1).fill(head),material:(typeof color==='string'?Cesium.Color.fromCssColorString(color):color)}});HC[group].push(e);return e;}
function addTree(x,s,r,h){const[lon,lat]=L(x,s);
  HC.garten.push(viewer.entities.add({show:false,position:Cesium.Cartesian3.fromDegrees(lon,lat,h*0.4),cylinder:{length:h*0.8,topRadius:0.12,bottomRadius:0.18,material:Cesium.Color.fromCssColorString('#5c4632')}}));
  HC.garten.push(viewer.entities.add({show:false,position:Cesium.Cartesian3.fromDegrees(lon,lat,h*0.9),ellipsoid:{radii:new Cesium.Cartesian3(r,r,r*0.78),material:Cesium.Color.fromCssColorString('#357a4e')}}));
}
function buildHouse(){
  const egF=[L(EGw0,fS),L(EGw1,fS),L(EGw1,bS),L(EGw0,bS)];
  const ogF=[L(EGw0,fS),L(OGw1,fS),L(OGw1,bS),L(EGw0,bS)];
  // 1 skizze: footprint glow + dashed border
  addPoly('skizze',egF,0.05,0.45,Cesium.Color.fromCssColorString('#39E0A6').withAlpha(.22));
  HC.skizze.push(viewer.entities.add({show:false,polyline:{positions:Cesium.Cartesian3.fromDegreesArray(flat(egF.concat([egF[0]]))),clampToGround:true,width:3,
    material:new Cesium.PolylineDashMaterialProperty({color:Cesium.Color.fromCssColorString('#39E0A6'),dashLength:18})}}));
  // 2 wireframe edges (EG + OG)
  const edges=(c,z0,z1)=>{c.forEach((p,i)=>{const q=c[(i+1)%c.length];
    HC.wire.push(viewer.entities.add({show:false,polyline:{positions:Cesium.Cartesian3.fromDegreesArrayHeights([p[0],p[1],z0,q[0],q[1],z0]),width:2,material:Cesium.Color.fromCssColorString('#39E0A6')}}));
    HC.wire.push(viewer.entities.add({show:false,polyline:{positions:Cesium.Cartesian3.fromDegreesArrayHeights([p[0],p[1],z1,q[0],q[1],z1]),width:2,material:Cesium.Color.fromCssColorString('#39E0A6')}}));
    HC.wire.push(viewer.entities.add({show:false,polyline:{positions:Cesium.Cartesian3.fromDegreesArrayHeights([p[0],p[1],z0,p[0],p[1],z1]),width:2,material:Cesium.Color.fromCssColorString('#39E0A6')}}));});};
  edges(egF,0,egTop); edges(ogF,ogBase,ogTop);
  // 3 rohbau (grow): EG + OG concrete
  eg=addPoly('rohbau',egF,0,0.01,'#b9c3cc'); og=addPoly('rohbau',ogF,ogBase,ogBase+0.01,'#b9c3cc');
  // bodenplatte
  addPoly('rohbau',[L(EGw0-.4,fS-.4),L(EGw1+.4,fS-.4),L(EGw1+.4,bS+.4),L(EGw0-.4,bS+.4)],0,0.22,'#8c98a4');
  // 4 shell (white) overlays
  addPoly('shell',egF,0,egTop,'#eef2f6'); addPoly('shell',ogF,ogBase,ogTop,'#eef2f6');
  // 5 windows: glass bands
  addBand('windows',egF,1.1,2.35,Cesium.Color.fromCssColorString('#86c2ec').withAlpha(.78));
  addBand('windows',ogF,ogBase+0.7,ogTop-0.5,Cesium.Color.fromCssColorString('#86c2ec').withAlpha(.78));
  // door
  addPoly('windows',[L(-1.0,fS-.05),L(0.6,fS-.05),L(0.6,fS+.06),L(-1.0,fS+.06)],0,2.15,'#33526b');
  // 6 dach: OG roof slab + exposed EG green roof + attika band
  addPoly('dach',ogF,ogTop,roofTop,'#d3dae1');
  addPoly('dach',[L(OGw1,fS),L(EGw1,fS),L(EGw1,bS),L(OGw1,bS)],egTop,egTop+0.12,'#2c8f63'); // green roof strip
  addBand('dach',ogF,roofTop,roofTop+0.5,Cesium.Color.fromCssColorString('#c4ccd4'));        // attika
  // 7 technik: WP + PV
  addPoly('technik',[L(EGw1+0.5,10.5),L(EGw1+1.7,10.5),L(EGw1+1.7,12.0),L(EGw1+0.5,12.0)],0,1.0,'#aeb9c4'); // WP
  for(let i=0;i<3;i++){const x0=EGw0+0.4+i*1.9;addPoly('technik',[L(x0,fS+0.6),L(x0+1.5,fS+0.6),L(x0+1.5,bS-0.6),L(x0,bS-0.6)],roofTop+0.03,roofTop+0.18,Cesium.Color.fromCssColorString('#12233a'));}
  // 8 garten: lawn + terrace + driveway + trees
  addPoly('garten',[L(-6,18),L(6,18),L(6,84),L(-6,84)],0,0.04,Cesium.Color.fromCssColorString('#2f7d4f').withAlpha(.5));
  addPoly('garten',[L(1.7,bS),L(5,bS),L(5,bS+4.5),L(1.7,bS+4.5)],0,0.10,'#b98a52'); // terrace
  addPoly('garten',[L(-3.4,0),L(-0.4,0),L(-0.4,fS),L(-3.4,fS)],0,0.05,'#c9b89a');     // driveway
  addTree(-4.5,32,1.7,4.8);addTree(4.6,42,1.9,5.2);addTree(-4.2,56,2.0,5.6);addTree(4.0,68,1.7,4.8);addTree(0,78,1.9,5.2);
}

/* phase control */
let housePhase=-1;
function tween(set,from,to,dur){const t0=performance.now();function f(n){let p=Math.min(1,(n-t0)/dur);const e=1-Math.pow(1-p,3);set(from+(to-from)*e);if(p<1)requestAnimationFrame(f);}requestAnimationFrame(f);}
function showGroup(g,on){HC[g].forEach(e=>e.show=on);}
function setHouse(p){
  const prev=housePhase; housePhase=p;
  showGroup('skizze',p>=1&&p<3);
  showGroup('wire',p===2);
  showGroup('rohbau',p>=3&&p<4);
  showGroup('shell',p>=4);
  showGroup('windows',p>=5);
  showGroup('dach',p>=6);
  showGroup('technik',p>=7);
  showGroup('garten',p>=8);
  if(p>=3){
    if(prev<3&&p>=3){ eg.polygon.extrudedHeight=0.01; og.polygon.extrudedHeight=ogBase+0.01;
      tween(v=>eg.polygon.extrudedHeight=v,0.01,egTop,1100);
      setTimeout(()=>tween(v=>og.polygon.extrudedHeight=v,ogBase+0.01,ogTop,1100),650);
    } else { eg.polygon.extrudedHeight=egTop; og.polygon.extrudedHeight=ogTop; }
  }
}

/* plot highlight */
let plotEnt,plotBorder;
function buildPlot(){
  const lot=[L(-6,0),L(6,0),L(6,85),L(-6,85)];
  plotEnt=viewer.entities.add({show:false,polygon:{hierarchy:Cesium.Cartesian3.fromDegreesArray(flat(lot)),height:0,extrudedHeight:0.3,material:Cesium.Color.fromCssColorString('#39E0A6').withAlpha(.16)}});
  plotBorder=viewer.entities.add({show:false,polyline:{positions:Cesium.Cartesian3.fromDegreesArray(flat(lot.concat([lot[0]]))),clampToGround:true,width:4,material:new Cesium.PolylineGlowMaterialProperty({glowPower:.3,color:Cesium.Color.fromCssColorString('#39E0A6')})}});
}

/* ============================================================ STOPS */
const TEAM=['Emilia Wagner','Janin Heyder','Jeremy Ritschel','Marlene Rether','Niklas Karl'];
const STOPS=[
 {card:{eyebrow:'Projektarbeit Hausbau · Real World Edition',title:'Vom Grundstück zum Eigenheim',sub:'Eine reale Standortanalyse und Bauvisualisierung in Niederwillingen, Thüringen — auf echten Satelliten- und Geodaten.',team:true},cam:{lon:11,lat:38,h:24e6,heading:0,pitch:-90,dur:0},cinematic:true},
 {eyebrow:['01','Welt'],title:'Ein Punkt auf der Welt',desc:'Jedes Bauprojekt beginnt mit einem Standort. Unsere Reise startet im Orbit.',cam:{lon:11,lat:42,h:19e6,heading:0,pitch:-90,dur:4000},speaker:0},
 {eyebrow:['02','Europa'],title:'Mitteleuropa',desc:'Im Herzen Europas liegt Deutschland.',cam:{lon:9.6,lat:50,h:4.0e6,heading:0,pitch:-89,dur:3600},speaker:0},
 {eyebrow:['03','Deutschland'],title:'Deutschland',desc:'Im geografischen Zentrum des Landes: der Freistaat Thüringen.',cam:{lon:10.4,lat:51.0,h:1.45e6,heading:0,pitch:-88,dur:3400},speaker:0},
 {eyebrow:['04','Thüringen'],title:'Das grüne Herz Deutschlands',desc:'Thüringen — Wälder, Felder und das Ilmtal prägen die Region.',cam:{lon:11.0,lat:50.92,h:300000,heading:0,pitch:-80,dur:3400},speaker:0,ref:.55},
 {eyebrow:['05','Ilm-Kreis'],title:'Ilm-Kreis',desc:'Zwischen Arnstadt, Ilmenau und Erfurt — bestens angebunden über A71 & A4.',cam:{lon:11.0,lat:50.80,h:66000,heading:0,pitch:-74,dur:3200},speaker:2,ref:.6},
 {eyebrow:['06','Stadtilm'],title:'Stadt Stadtilm',desc:'99326 Stadtilm — mit dem Ortsteil Niederwillingen.',cam:{lon:11.064,lat:50.777,h:11000,heading:8,pitch:-66,dur:3000},speaker:2,ref:.5},
 {eyebrow:['07','Niederwillingen'],title:'Niederwillingen',desc:'Ein ruhiger Ortsteil im Ilmtal — überwiegend Einfamilienhäuser.',cam:{lon:11.041,lat:50.7685,h:2300,heading:14,pitch:-55,dur:3000},speaker:0},
 {eyebrow:['08','Unter dem Berge'],title:'Unter dem Berge 4',desc:'Die Zieladresse im Ortskern — mit echter Nachbarbebauung und Zufahrt.',cam:{lon:11.03525,lat:50.77035,h:145,heading:34,pitch:-24,dur:3000},speaker:2,street:true},
 {eyebrow:['09','Das Grundstück'],title:'971 m² Bauland',desc:'Ein langer, schmaler Zuschnitt: ca. 12 m breit, 85 m tief — voll erschlossen.',stats:[['971','m²','Fläche'],['55.000','€','Kaufpreis'],['12 × 85','m','Zuschnitt']],cam:{lon:11.035887,lat:50.771032,h:52,heading:30,pitch:-31,dur:2600},speaker:2,plot:true,house:0},
 {eyebrow:['10','Übergang'],title:'Von der Realität zur Vision',desc:'Das reale Grundstück verwandelt sich in unsere Planung — Vermessung, Baufenster, Architektur.',transition:true,arch:0,speaker:3},
 {eyebrow:['11','Vermessung'],title:'Vermessung & Blueprint',desc:'Grundstücksgrenzen, Achsen und das Baufenster für das Einfamilienhaus.',arch:1,speaker:3},
 {eyebrow:['12','Modell'],title:'Drahtgittermodell',desc:'Das Volumen entsteht — 1,5 Geschosse: Vollgeschoss plus Staffelgeschoss.',arch:2,speaker:3},
 {eyebrow:['13','Rohbau'],title:'Fundament',desc:'Stahlbeton-Bodenplatte (C25/30) auf dem vermessenen Baufenster.',arch:3,speaker:4},
 {eyebrow:['14','Rohbau'],title:'Erdgeschoss',desc:'Tragende Wände und erste Stahlbetondecke — Vollgeschoss 9,42 × 9,42 m.',arch:4,speaker:4},
 {eyebrow:['15','Rohbau'],title:'Obergeschoss',desc:'Zurückgesetztes Staffelgeschoss 6,17 × 9,42 m mit Dachterrasse.',arch:5,speaker:1},
 {eyebrow:['16','Dach'],title:'Flachdach',desc:'Attika, Abdichtung und umlaufende Dachkante.',arch:6,speaker:3},
 {eyebrow:['17','Hülle'],title:'Fenster & Haustür',desc:'Großflächige 3-fach-Verglasung holt Licht in die offenen Wohnräume.',arch:7,speaker:1},
 {eyebrow:['18','Fassade'],title:'Holzfassade',desc:'Warme, hochgedämmte Holzfassade auf KfW-40-Niveau.',arch:8,speaker:4},
 {eyebrow:['19','Technik'],title:'Wärmepumpe & Photovoltaik',desc:'Luft-Wasser-Wärmepumpe, PV auf dem Dach, Fußbodenheizung & KWL-Lüftung.',arch:9,speaker:4},
 {eyebrow:['20','Außenanlagen'],title:'Garten & Terrasse',desc:'Terrasse, Zufahrt und der tiefe Garten auf 85 m Grundstückstiefe.',arch:10,speaker:1},
 {eyebrow:['21','Fertigstellung'],title:'Das fertige Eigenheim',desc:'Aus 971 m² Bauland wird ein modernes Zuhause — im Abendlicht.',arch:11,speaker:3},
 {eyebrow:['22','Vorher / Nachher'],title:'Vorher — das leere Grundstück',desc:'971 m² unbebautes Bauland an der Straße „Unter dem Berge".',arch:0,match:{phase:0,cam:[18,8.5,30,0,3,-1],dur:2000},speaker:2},
 {eyebrow:['23','Vorher / Nachher'],title:'Nachher — das fertige Eigenheim',desc:'Aus demselben Grundstück entsteht ein modernes, nachhaltiges Zuhause — identische Perspektive.',arch:11,match:{phase:17,cam:[15,7,25,0,3,-1],dur:6000},speaker:2},
 {card:{eyebrow:'Virtuelle Besichtigung',title:'Willkommen im Haus',sub:'Ein Rundgang durch die Wohnräume — von Wohnen und Küche bis Schlafen, Kinder, Bad und Balkon.'},arch:11,cinematic:true},
 {eyebrow:['24','Wohnen'],title:'Wohnzimmer',desc:'Offener Wohnbereich mit U-Sofa und bodentiefer Verglasung zum Garten.',arch:16,tour:true,speaker:0},
 {eyebrow:['25','Küche'],title:'Küche & Essbereich',desc:'Offene Küchenzeile mit Kochinsel — verbunden mit dem Wohnraum.',arch:17,tour:true,speaker:1},
 {eyebrow:['26','Schlafen'],title:'Schlafzimmer',desc:'Ruhiger Rückzugsort im Obergeschoss mit Zugang zur Dachterrasse.',arch:20,tour:true,speaker:3},
 {eyebrow:['27','Kinder'],title:'Kinderzimmer K1 & K2',desc:'Zwei separate Zimmer — als Kinder- oder Arbeitszimmer nutzbar.',arch:21,tour:true,speaker:3},
 {eyebrow:['28','Bad'],title:'Badezimmer',desc:'Familienbad im Obergeschoss mit bodengleicher Dusche und Waschtisch.',arch:22,tour:true,speaker:1},
 {eyebrow:['29','Außen'],title:'Balkon & Terrasse',desc:'Private Dachterrasse mit Blick über den tiefen Garten ins Grüne.',arch:23,tour:true,speaker:0},
 {card:{eyebrow:'Niederwillingen · Thüringen · 2026',title:'Vielen Dank für Ihre Aufmerksamkeit.',sub:'Projektarbeit Hausbau — Sebastian-Lucius-Schule Erfurt',team:true},arch:11,cinematic:true},
];
const BUILD_LABELS=['Architektenskizze','Drahtgittermodell','Rohbau','Gebäudehülle','Fenster','Flachdach','Technik','Außenanlagen','Fertigstellung'];

/* ============================================================ ENGINE */
const HERO={lon:11.035887,lat:50.771032,h:52,heading:30,pitch:-31};
let idx=0, orbiting=false, auto=false, autoT=null, anchorCam=HERO;
function fmtCoord(lon,lat){const ns=lat>=0?'N':'S',ew=lon>=0?'E':'W';return `${Math.abs(lat).toFixed(4)}° ${ns} · ${Math.abs(lon).toFixed(4)}° ${ew}`;}

function orbitTick(){if(!orbiting)return;const c=Cesium.Cartesian3.fromDegrees(plotCenter.lon,plotCenter.lat-0.00018,6);window.__oh+=0.0013;viewer.camera.lookAt(c,new Cesium.HeadingPitchRange(window.__oh,D(-22),132));}
function stopOrbit(){if(orbiting){orbiting=false;viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);}}
function startOrbit(){window.__oh=D(20);orbiting=true;}

/* ---- interior rooms: austauschbares Bild-Modul (rooms/<key>.jpg) ---- */
const ROOMS=[{key:'wohnzimmer',name:'Wohnzimmer'},{key:'kueche',name:'Küche'},{key:'schlafzimmer',name:'Schlafzimmer'},{key:'kinderzimmer',name:'Kinderzimmer'},{key:'bad',name:'Badezimmer'},{key:'balkon',name:'Balkon & Terrasse'}];
let _rmActive=0;
function hideRooms(){const r=document.getElementById('rooms');if(r)r.classList.remove('show');}
function showRoom(i){const room=ROOMS[i];document.getElementById('rooms').classList.add('show');
  const a=document.getElementById('rmA'),b=document.getElementById('rmB'),ph=document.getElementById('rmPh');
  const cur=_rmActive?b:a,nxt=_rmActive?a:b,src='rooms/'+room.key+'.jpg';
  ph.innerHTML='<div class="frame"><div class="badge">Fotorealistisches Rendering folgt</div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5L5 19"/></svg></div><div class="slot">austauschbar · <code>rooms/'+room.key+'.jpg</code></div>';
  const test=new Image();
  test.onload=()=>{nxt.src=src;nxt.classList.remove('kb');void nxt.offsetWidth;nxt.classList.add('kb');nxt.style.opacity='1';cur.style.opacity='0';ph.style.opacity='0';_rmActive=1-_rmActive;};
  test.onerror=()=>{a.style.opacity='0';b.style.opacity='0';ph.style.opacity='1';ph.classList.remove('kb');void ph.offsetWidth;ph.classList.add('kb');};
  test.src=src;}

function apply(i,prevI){
  const s=STOPS[i];
  const cz=document.getElementById('cesium'),th=document.getElementById('three'),bp=document.getElementById('blueprint');
  const isArch=typeof s.arch==='number', isRoom=typeof s.room==='number';
  if(!isRoom) hideRooms();
  if(isRoom){
    stopOrbit(); bp.classList.remove('show');
    th.style.opacity='0'; cz.style.opacity='0'; cz.style.filter='none';
    if(window.ARCH)window.ARCH.setActive(false); viewer.useDefaultRenderLoop=false;
    showRoom(s.room); $('#coord').textContent='VIRTUELLE BESICHTIGUNG';
  } else if(s.transition){
    stopOrbit();
    if(plotEnt){plotEnt.show=true;plotBorder.show=true;}
    if(window.ARCH){window.ARCH.setActive(true);window.ARCH.goStep(isArch?s.arch:0);}
    cz.style.filter='blur(7px) brightness(.72)'; bp.classList.add('show');
    setTimeout(()=>{th.style.opacity='1';cz.style.opacity='0';},1100);
    setTimeout(()=>{bp.classList.remove('show');viewer.useDefaultRenderLoop=false;},2700);
    sc.globe.enableLighting=false; $('#coord').textContent='REALITÄT → VISION';
  } else if(isArch){
    stopOrbit(); bp.classList.remove('show'); viewer.useDefaultRenderLoop=false;
    th.style.opacity='1'; cz.style.opacity='0'; cz.style.filter='none';
    if(window.ARCH){window.ARCH.setActive(true);
      if(s.match){window.ARCH.matchShot(s.match.phase,s.match.cam,s.match.dur);}
      else{window.ARCH.goStep(s.arch);}}
    $('#coord').textContent=s.match?'VORHER · NACHHER':s.tour?'VIRTUELLE BESICHTIGUNG':'ARCHITEKTUR-VISION';
  } else {
    viewer.useDefaultRenderLoop=true; if(window.ARCH)window.ARCH.setActive(false);
    th.style.opacity='0'; cz.style.opacity='1'; cz.style.filter='none'; bp.classList.remove('show');
    if(!s.orbit) stopOrbit();
    if(s.cam){ const c=s.cam; if(c.h<6000) anchorCam=c;
      viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(c.lon,c.lat,c.h),orientation:{heading:D(c.heading||0),pitch:D(c.pitch||-90),roll:0},duration:(c.dur||3000)/1000,easingFunction:Cesium.EasingFunction.CUBIC_IN_OUT});
      $('#coord').textContent=fmtCoord(c.lon,c.lat);
    } else {
      if(!s.orbit && anchorCam && viewer.camera.positionCartographic.height>800){const c=anchorCam;
        viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(c.lon,c.lat,c.h),orientation:{heading:D(c.heading||0),pitch:D(c.pitch||-90),roll:0},duration:1.2,easingFunction:Cesium.EasingFunction.CUBIC_IN_OUT});}
      $('#coord').textContent=fmtCoord(plotCenter.lon,plotCenter.lat);
    }
    sc.globe.enableLighting=!!(s.cam&&s.cam.h>180000);
    refLayer.alpha=(s.ref||0);
    streetEnt.forEach(e=>e.show=!!(s.street||s.plot||i>=8));
    if(plotEnt){const pv=!!s.plot;plotEnt.show=pv;plotBorder.show=pv;}
    if(typeof s.house==='number') setHouse(s.house);
    if(s.orbit) startOrbit();
  }
  // ---- UI ----
  const ui=$('#ui');
  ui.classList.toggle('cinematic',!!s.cinematic);
  const card=$('#card');
  if(s.card){ card.querySelector('.card-eyebrow').textContent=s.card.eyebrow;
    card.querySelector('.card-title').textContent=s.card.title;
    card.querySelector('.card-sub').textContent=s.card.sub||'';
    card.querySelector('.card-team').innerHTML=s.card.team?TEAM.map(t=>`<span><i></i>${t}</span>`).join(''):'';
    card.classList.add('show'); $('#lower').classList.remove('show');
  } else { card.classList.remove('show');
    const lo=$('#lower');
    lo.querySelector('.l-num').textContent=s.eyebrow[0];
    lo.querySelector('.l-tag').textContent=s.eyebrow[1];
    lo.querySelector('.l-title').textContent=s.title;
    lo.querySelector('.l-desc').textContent=s.desc||'';
    lo.querySelector('.l-stats').innerHTML=(s.stats||[]).map(st=>`<div class="st"><b>${st[0]}${st[1]?`<u>${st[1]}</u>`:''}</b><span>${st[2]}</span></div>`).join('');
    lo.classList.add('show');
  }
  // rail (build phases)
  const rail=$('#rail');
  if(typeof s.build==='number'){ rail.classList.add('show');
    rail.innerHTML=BUILD_LABELS.map((l,j)=>`<div class="r ${j<s.build?'done':''} ${j===s.build?'cur':''}"><span class="nm">${l}</span><span class="d"></span></div>`).join('');
  } else rail.classList.remove('show');
  // speaker
  const sp=$('#speaker');
  if(typeof s.speaker==='number'&&!s.card){sp.querySelector('.nm').textContent=TEAM[s.speaker];sp.classList.add('show');}else sp.classList.remove('show');
  // counter + progress
  $('#counter').innerHTML=`<b>${String(i+1).padStart(2,'0')}</b><span>/ ${STOPS.length}</span>`;
  $('#progress i').style.width=`${(i/(STOPS.length-1))*100}%`;
}
function go(d){const ni=Math.max(0,Math.min(STOPS.length-1,idx+d));if(ni===idx)return;const p=idx;idx=ni;apply(idx,p);hideHint();}
function jump(i){const p=idx;idx=Math.max(0,Math.min(STOPS.length-1,i));apply(idx,p);hideHint();}

/* auto-fly */
function toggleAuto(){auto=!auto;if(auto)scheduleAuto();else if(autoT){clearTimeout(autoT);autoT=null;}}
function scheduleAuto(){if(!auto)return;const s=STOPS[idx];const wait=(s.cam?(s.cam.dur||3000):1500)+ (s.card?3500:2600);autoT=setTimeout(()=>{if(idx<STOPS.length-1){go(1);scheduleAuto();}else auto=false;},wait);}

let hintT=setTimeout(hideHint,7000);
function hideHint(){const h=$('#hint');if(h)h.style.opacity=0;clearTimeout(hintT);}
document.addEventListener('keydown',e=>{
  if(['ArrowRight',' ','PageDown','ArrowDown'].includes(e.key)){e.preventDefault();go(1);}
  else if(['ArrowLeft','PageUp','ArrowUp'].includes(e.key)){e.preventDefault();go(-1);}
  else if(e.key==='Home')jump(0); else if(e.key==='End')jump(STOPS.length-1);
  else if(e.key.toLowerCase()==='f'){if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();}
  else if(e.key.toLowerCase()==='r')toggleAuto();
});
let clickArmed=true;
viewer.canvas.addEventListener('click',e=>{const x=e.clientX/window.innerWidth;if(x>0.66)go(1);else if(x<0.30)go(-1);});

/* ============================================================ BOOT */
buildPlot(); buildHouse();
if(window.SITE){renderSite(window.SITE);} else {fetch('assets/site.json').then(r=>r.json()).then(renderSite).catch(()=>{});}
function hideLoader(){const l=$('#loading');if(l)l.classList.add('hide');}
function showError(html){const l=$('#loading');if(!l)return;l.classList.remove('hide');l.innerHTML='<div style="max-width:600px;text-align:center;padding:0 32px;line-height:1.65;color:#EAF1F8;font-size:15.5px">'+html+'</div>';}
let booted=false;
viewer.scene.postRender.addEventListener(()=>{ if(booted)return; if(viewer.scene.globe.tilesLoaded){booted=true;setTimeout(hideLoader,400);} });
// health check: if the globe never streams tiles, explain why (file:// blocks Cesium workers, or no internet)
setTimeout(()=>{ if(booted)return;
  if(location.protocol==='file:'){
    showError('🛰️ <b style="color:#39E0A6">Satellitendaten brauchen einen lokalen Server</b><br><br>Diese Edition lädt Karten &amp; 3D-Engine live — das funktioniert <b>nicht</b> per Doppelklick auf die HTML-Datei (der Browser blockiert dann die nötigen Web-Worker).<br><br>👉 Bitte den Ordner <b>„Hausbau-Real-World-Edition"</b> öffnen und dort <b>▶&nbsp;Praesentation&nbsp;starten.bat</b> doppelklicken — Browser öffnet automatisch.<br><br><span style="color:#9DB2C6;font-size:13px">Alternativ im Ordner ein Terminal: <code>node server.js</code> → <code>http://localhost:5734</code></span>');
  } else {
    showError('🛰️ <b style="color:#39E0A6">Satellitendaten konnten nicht geladen werden</b><br><br>Bitte Internetverbindung prüfen — die Real-World-Edition streamt Satellitenkacheln (Esri) und die 3D-Engine (Cesium) live.<br><br><span style="color:#9DB2C6;font-size:13px">Seite neu laden, oder anderes Netz / Browser (Chrome, Edge) probieren.</span>');
  }
}, 9000);
viewer.scene.preRender.addEventListener(orbitTick); // drives the drone orbit (no-op until orbiting)
apply(0,0);
window.__deck2={go,jump,STOPS,viewer,setHouse,STOPS_len:STOPS.length};

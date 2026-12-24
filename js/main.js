import * as THREE from 'three';

const mount=document.querySelector('#stage');
const loading=document.querySelector('#loading');
const errorBox=document.querySelector('#error');
const growthLabel=document.querySelector('#growth-label');
let renderer,scene,camera,tree,seed,seedStem,snow,starLight;
let branchTiers=[],bulbs=[],ornaments=[],decorations=[],growthProgress=0;
let lightsOn=true,snowOn=true,autoRotate=true,dragging=false;
let rotationY=0,rotationX=0,lastX=0,lastY=0;
let growthStart=performance.now(),growing=true;
const clock=new THREE.Clock();
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};

try{init();}catch(err){console.error(err);errorBox.hidden=false;loading.classList.add('done');}

function init(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x07100e);
  scene.fog=new THREE.FogExp2(0x07100e,.025);
  camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);
  camera.position.set(0,4.1,16.8);camera.lookAt(0,3.35,0);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.28;
  mount.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xc7d8d0,0x18231b,1.15));
  const moon=new THREE.DirectionalLight(0xb8d0c4,2.1);moon.position.set(-6,10,-5);moon.castShadow=true;scene.add(moon);
  const warm=new THREE.PointLight(0xffc77b,42,17);warm.position.set(1,3,4);scene.add(warm);
  const rim=new THREE.PointLight(0x4d9270,34,19);rim.position.set(5,5,-5);scene.add(rim);
  buildGround();buildSeed();buildTree();buildSnow();buildStars();wireControls();
  setTimeout(()=>loading.classList.add('done'),650);
  animate();
}

function buildGround(){
  const floor=new THREE.Mesh(new THREE.CircleGeometry(6.5,96),new THREE.MeshStandardMaterial({color:0x101c16,roughness:.95,metalness:.04}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.09;floor.receiveShadow=true;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.RingGeometry(2.6,5.4,96),new THREE.MeshBasicMaterial({color:0xcab681,transparent:true,opacity:.13,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=-.075;scene.add(ring);
  const pool=new THREE.PointLight(0xd8b77b,13,8);pool.position.set(0,.2,1);scene.add(pool);
}

function buildSeed(){
  seed=new THREE.Group();scene.add(seed);
  const seedMat=new THREE.MeshStandardMaterial({color:0x9a7544,roughness:.72});
  const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(.13,1),seedMat);shell.scale.set(.8,1.35,.8);seed.add(shell);
  const sproutMat=new THREE.MeshStandardMaterial({color:0x6d9a65,roughness:.7});
  seedStem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.025,.36,7),sproutMat);seedStem.position.y=.22;seedStem.scale.y=.001;seed.add(seedStem);
  const leafA=new THREE.Mesh(new THREE.ConeGeometry(.09,.27,7),new THREE.MeshStandardMaterial({color:0x4e8053}));
  leafA.rotation.z=-.8;leafA.position.set(-.07,.39,0);leafA.scale.setScalar(.001);seed.add(leafA);
  const leafB=leafA.clone();leafB.rotation.z=.8;leafB.position.x=.07;seed.add(leafB);
  seed.userData.leaves=[leafA,leafB];
  seed.position.set(innerWidth>760?1.95:.18,.04,.05);
}

function buildTree(){
  tree=new THREE.Group();tree.position.x=innerWidth>760?1.95:.18;scene.add(tree);
  const trunkMat=new THREE.MeshStandardMaterial({color:0x553923,roughness:.96});
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.17,.28,1.7,12),trunkMat);
  trunk.position.y=.85;trunk.scale.y=.001;trunk.castShadow=true;tree.add(trunk);tree.userData.trunk=trunk;

  const greens=[
    new THREE.MeshStandardMaterial({color:0x183f2b,roughness:.88}),
    new THREE.MeshStandardMaterial({color:0x245638,roughness:.84}),
    new THREE.MeshStandardMaterial({color:0x2e6541,roughness:.82}),
    new THREE.MeshStandardMaterial({color:0x3c7048,roughness:.84})
  ];
  const branchMat=new THREE.MeshStandardMaterial({color:0x65472d,roughness:1});
  const branchCount=10;
  for(let tier=0;tier<branchCount;tier++){
    const tierGroup=new THREE.Group();
    const y=.78+tier*.66;
    tierGroup.position.y=y;
    const taper=1-tier/(branchCount+.35);
    const length=2.18*Math.pow(taper,.82)+.13;
    const count=7+(tier%3);
    for(let j=0;j<count;j++){
      const angle=(j/count)*Math.PI*2+(tier%2)*.22;
      const branch=new THREE.Group();branch.rotation.y=angle;
      const start=new THREE.Vector3(0,0,0);
      const end=new THREE.Vector3(length,-.25* taper,0);
      branch.add(cylinderBetween(start,end,.045*(.7+taper),branchMat));
      for(let k=0;k<3;k++){
        const x=length*(.28+k*.22);
        const cone=new THREE.Mesh(new THREE.ConeGeometry(.25*taper+.055,.76*taper+.22,7),greens[(tier+j+k)%greens.length]);
        cone.rotation.z=-Math.PI/2+.28;
        cone.position.set(x,-.08-k*.025,0);
        cone.scale.set(1,1,.76);
        cone.castShadow=true;branch.add(cone);
        const far=new THREE.Mesh(new THREE.ConeGeometry(.16*taper+.04,.5*taper+.15,7),greens[(tier+j+k+1)%greens.length]);
        far.rotation.z=-Math.PI/2+.18;far.position.set(x+.17,-.12,((k%2)?1:-1)*.11);far.scale.set(1,1,.8);branch.add(far);
      }
      // Fine needle tips give each bough a softer, less geometric silhouette.
      for(let n=0;n<3;n++){
        const tip=new THREE.Mesh(new THREE.ConeGeometry(.075*taper+.025,.42*taper+.12,6),greens[(tier+j+n)%greens.length]);
        tip.rotation.z=-Math.PI/2+.35;tip.position.set(length*.72+n*.1,-.18,-.12+n*.12);branch.add(tip);
      }
      tierGroup.add(branch);
    }
    tree.add(tierGroup);branchTiers.push(tierGroup);
  }

  buildLightString();
  buildOrnaments();
  buildTopper();
  buildGifts();
}

function cylinderBetween(a,b,r,material){
  const d=new THREE.Vector3().subVectors(b,a);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.68,r,d.length(),7),material);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  mesh.castShadow=true;return mesh;
}

function buildLightString(){
  const points=[],turns=9.7,steps=620;
  for(let i=0;i<=steps;i++){
    const t=i/steps,y=.9+t*6.0,r=2.28*Math.pow(1-t,.84)+.08,a=t*Math.PI*2*turns;
    points.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));
  }
  const wire=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xc5a66b,transparent:true,opacity:.62}));
  tree.add(wire);decorations.push(wire);
  const colors=[0xffd28a,0xf4e8c1,0xe6a75c,0xb7d7ad];
  colors.forEach(c=>{});
  for(let i=0;i<145;i++){
    const t=.025+Math.random()*.95,y=.9+t*6.0,r=2.28*Math.pow(1-t,.84)+.085,a=t*Math.PI*2*turns;
    const color=colors[i%colors.length];
    const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2.2,roughness:.22});
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.014,9,8),mat);
    bulb.position.set(Math.cos(a)*r,y,Math.sin(a)*r);tree.add(bulb);bulbs.push(bulb);
  }
}

function buildOrnaments(){
  const palette=[0x9e3540,0xc7a35f,0x286b5a,0x9a8052,0xe8dfc9];
  const mats=palette.map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.68,roughness:.2,emissive:c,emissiveIntensity:.08}));
  for(let i=0;i<42;i++){
    const t=.12+Math.random()*.77,y=.95+t*5.7,r=2.18*Math.pow(1-t,.84)+.04,a=Math.random()*Math.PI*2;
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.075+Math.random()*.035,14,12),mats[i%palette.length]);
    ball.position.set(Math.cos(a)*r,y,Math.sin(a)*r);ball.castShadow=true;tree.add(ball);ornaments.push(ball);decorations.push(ball);
  }
}
function buildTopper(){
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2===0?.34:.15,x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y);}
  shape.closePath();
  const star=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.025,bevelThickness:.025}),new THREE.MeshStandardMaterial({color:0xffd98c,emissive:0xffb94d,emissiveIntensity:2.5,metalness:.55,roughness:.2}));
  const top=new THREE.Group();top.position.set(0,7.45,0);top.add(star);tree.add(top);tree.userData.topper=top;decorations.push(top);
  starLight=new THREE.PointLight(0xffd18a,52,8);starLight.position.set(0,7.5,0);tree.add(starLight);decorations.push(starLight);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlow(),color:0xffd18a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  glow.position.set(0,7.48,0);glow.scale.set(2.1,2.1,1);tree.add(glow);decorations.push(glow);
}
function makeGlow(){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.2,'rgba(255,211,137,.65)');g.addColorStop(1,'rgba(255,170,60,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
}
function buildGifts(){
  const colors=[0x812e3d,0x174c3a,0xb18b4e,0x263e50];
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2,r=.55+Math.random()*.5,w=.38+Math.random()*.18,h=.32+Math.random()*.16,g=new THREE.Group();
    g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=-a;
    const box=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshStandardMaterial({color:colors[i%colors.length],roughness:.4,metalness:.16}));
    box.position.y=h/2;box.castShadow=true;g.add(box);
    const ribbon=new THREE.Mesh(new THREE.BoxGeometry(w+.02,.035,.065),new THREE.MeshStandardMaterial({color:0xe0c17d,metalness:.6,roughness:.25}));
    ribbon.position.y=h+.018;g.add(ribbon);
    tree.add(g);decorations.push(g);
  }
}

function buildSnow(){
  const count=1100,positions=new Float32Array(count*3),speeds=new Float32Array(count);
  for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*17;positions[i*3+1]=Math.random()*12;positions[i*3+2]=(Math.random()-.5)*13;speeds[i]=.3+Math.random()*.85;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  snow=new THREE.Points(geo,new THREE.PointsMaterial({color:0xe6f0e9,size:.035,transparent:true,opacity:.78}));
  snow.userData.speeds=speeds;scene.add(snow);
}
function buildStars(){
  const points=[];for(let i=0;i<260;i++)points.push((Math.random()-.5)*32,Math.random()*17-1,-7-Math.random()*15);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xc5d8c9,size:.018,transparent:true,opacity:.65})));
}
function wireControls(){
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;rotationY+=(e.clientX-lastX)*.008;rotationX=THREE.MathUtils.clamp(rotationX+(e.clientY-lastY)*.003,-.18,.18);lastX=e.clientX;lastY=e.clientY});
  canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
  canvas.addEventListener('wheel',e=>{camera.position.z=THREE.MathUtils.clamp(camera.position.z+e.deltaY*.009,10,21)},{passive:true});
  document.querySelector('#lights-toggle').onclick=e=>{lightsOn=!lightsOn;bulbs.forEach(b=>b.visible=lightsOn);starLight.intensity=lightsOn?52:8;e.currentTarget.classList.toggle('active',lightsOn)};
  document.querySelector('#snow-toggle').onclick=e=>{snowOn=!snowOn;snow.visible=snowOn;e.currentTarget.classList.toggle('active',snowOn)};
  document.querySelector('#rotate-toggle').onclick=e=>{autoRotate=!autoRotate;e.currentTarget.classList.toggle('active',autoRotate)};
  document.querySelector('#replay').onclick=()=>{growthStart=performance.now();growing=true;camera.position.set(0,4.1,16.8);camera.lookAt(0,3.35,0);};
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));tree.position.x=innerWidth>760?1.95:.18;seed.position.x=innerWidth>760?1.95:.18});
}

function animate(){
  requestAnimationFrame(animate);
  const elapsed=clock.getElapsedTime(),now=performance.now();
  if(growing){
    const p=clamp((now-growthStart)/7600);growthProgress=p;
    const trunkP=smooth(0,.23,p);
    tree.userData.trunk.scale.y=Math.max(.001,trunkP);
    tree.userData.trunk.position.y=.85*trunkP;
    branchTiers.forEach((tier,i)=>{
      const start=.12+i*.067;
      const q=smooth(start,start+.13,p);
      tier.scale.setScalar(Math.max(.001,q));
    });
    const seedP=smooth(0,.16,p);
    seedStem.scale.y=Math.max(.001,seedP);
    seed.userData.leaves.forEach(l=>l.scale.setScalar(smooth(.05,.22,p)));
    seed.visible=p<.32;
    if(p<.2)growthLabel.textContent='A NEW BEGINNING';
    else if(p<.62)growthLabel.textContent='BRANCHES FIND THE LIGHT';
    else if(p<.96)growthLabel.textContent='GROWING INTO WONDER';
    else growthLabel.textContent='FULLY GROWN · EVERGREEN';
    if(p>=1)growing=false;
  }
  decorations.forEach(item=>item.visible=growthProgress>.76);
  bulbs.forEach(b=>b.visible=lightsOn&&growthProgress>.76);
  if(autoRotate&&!dragging)rotationY+=.0018;
  tree.rotation.y=rotationY;tree.rotation.x=rotationX;
  tree.userData.topper.rotation.y=Math.sin(elapsed*.65)*.12;
  ornaments.forEach((o,i)=>{o.rotation.y=elapsed*.18+i;o.rotation.x=Math.sin(elapsed+i)*.12});
  const pos=snow.geometry.attributes.position.array,speeds=snow.userData.speeds;
  for(let i=0;i<speeds.length;i++){pos[i*3+1]-=speeds[i]*.012;if(pos[i*3+1]<-.3){pos[i*3+1]=12;pos[i*3]=(Math.random()-.5)*17}}
  snow.geometry.attributes.position.needsUpdate=true;
  renderer.render(scene,camera);
}
/* The child's own character as an actor in every acted story: it does the helping wherever the child touches.
   It is the same dressed picture as in the house, moved by assets/me/rig.js, so its clothes are always its own.
   Loaded after scene.js and rig.js, before acted.js. */
{const st=Me.st||{g:'girl',...AVATAR_START.girl},K=1.5,X0=30,Y0=-16,CW=260,CH=330;   /* K: story points to one of the avatar's units, at size 1 */
 const pic=u=>new Promise((r,no)=>{const i=new Image;i.onload=()=>r(i);i.onerror=no;i.src=u}),can=(w,h)=>{const k=document.createElement('canvas');k.width=w;k.height=h;return k},svg=o=>pic('data:image/svg+xml,'+encodeURIComponent(avatarSVG(st,o)));
 /* the same numbers as the other actors' faces: smile, blink, talking small and open, laugh, sad, surprised, walking */
 const FACE=[{},{eyes:'happy'},{face:'grin'},{face:'laugh'},{face:'laugh'},{face:'sad'},{face:'wow'},{}],heads=[];let rig;
 const art=n=>fetch(`assets/drawings/face_${st.g}_${n}.webp`).then(r=>r.ok?r.blob():Promise.reject()).then(b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)})).catch(()=>null);
 window.childActor=async()=>{const b=await svg({body:1,crop:MeRig.CROP}),k=can(536,1052);k.getContext('2d').drawImage(b,0,0,536,1052);rig=new MeRig.Rig(k,{wide:st.wear.extra==='float'});
  await Promise.all(FACE.map(async(o,i)=>{const im=await svg({head:1,crop:`${X0} ${Y0} ${CW} ${CH}`,...o,face:o.face&&await art(o.face)}),h=can(CW*2,CH*2),g=h.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,CW*2,CH*2);
   /* long hair was painted over a light collar and carries a pale fringe */
   if(!st.wear.head){const y=(178-Y0)*2,d=g.getImageData(0,y,CW*2,CH*2-y),p=d.data;for(let j=0;j<p.length;j+=4)if(p[j]>170&&p[j+1]>140&&p[j+2]>115)p[j+3]=0;g.putImageData(d,0,y)}heads[i]=h}));
  return{head:'me',set:'me',top:[200,200,200],leg:[200,200,200]}};
 const swap=P=>({...P,x:-P.x,lean:-P.lean,tilt:-P.tilt,arm:[P.arm[1],P.arm[0]],foot:[P.foot[1],P.foot[0]]});
 /* what each of the actors' poses is for this one; done towards its right, and turned round when it looks left */
 const NAME={carry0:'rest',carry2:'cheer',carry4:'hold',carry5:'give',carry6:'cheer',feelings0:'rest',feelings1:'wow',feelings7:'wave',kindness2:'hold'};
 const MORE={knock:t=>MeRig.make({over:1,arm:[[54,300,0],[74,172+Math.abs(Math.sin(t*16))*12,.2]],lean:.03}),give:()=>MeRig.make({arm:[[16,256,-.3],[84,236,0]],lean:.04}),reach:()=>MeRig.make({})};
 /* a: the actor; grab: a place in the story its hands are on */
 window.drawChild=(a,g,dt,now,night,T)=>{const s=a.s*K,sec=now/1000,dir=a.dir<0?-1:1,name=a.sh==='knock'?'knock':NAME[a.sh+a.fr]||'rest';
  if(a.was!==name){a.was=name;a.since=sec}let P;
  if(a.going)P=MeRig.gait(a.d/K/(a.quick?118:76),dir,a.quick);else{P=(MORE[name]||MeRig.POSE[name])(name==='rest'?sec+a.seed:sec-a.since);if(dir<0&&(MORE[name]||name==='wave'))P=swap(P)}
  if(a.sh==='carry'||a.sh==='feelings')P.jump=0;   /* the story makes the jumps itself */
  const G=a.grab;if(G){const X=(G.x-a.x)/s+160,Y=(G.y-a.y+(a.jump||0))/s+494,near=X>160?1:0;P.arm[near]=[(near?1:-1)*(X-160)-4,Y+6,0,1];P.arm[1-near]=[(near?-1:1)*(X-160)+26*(near?1:1),Y+14,0,1];const far=Math.abs(X-160)>70;if(far)P.arm[1-near]=[30,258,-.3];P.lean+=(near?1:-1)*.04}
  for(const h in a.hold)if(a.hold[h]&&h!=='both'){const q=(h==='back')===(dir>0)?0:1;P.arm[q]=[80,268,-.2]}
  P.tilt+=a.tilt;P.lean+=a.tilt*.5;P=a.P=MeRig.ease(a.P,P,Math.min(.05,dt/1000),G?20:13);
  let f=a.face;if(a.talk)f=[2,3,0,2,3,2,0,3][Math.floor(now/115)%8];else if((f===0||f===7)&&(now+a.seed)%3300<130)f=1;
  const jy=(a.jump||0)+P.jump*s;g.save();g.globalAlpha=a.al;g.fillStyle='rgba(30,15,40,.25)';g.beginPath();g.ellipse(a.x,a.y-3,84*a.s*(1-Math.min(200,jy)/300),13*a.s,0,0,7);g.fill();
  const put=(t,x,y)=>{t.translate(x,y);t.scale(s,s);rig.set(P);
   for(const h in a.hold){const o=a.hold[h];if(!o)continue;const q=(h==='back')===(dir>0)?0:1,[hx,hy]=h==='both'?rig.hands[0].map((v,i)=>(v+rig.hands[1][i])/2):rig.hands[q],c=a.hx[h]||(a.hx[h]={r:0,x:a.x}),v=(a.x-c.x)/Math.max(dt,1);c.x=a.x;c.r+=(Math.max(-.2,Math.min(.2,-v*.35+Math.sin(now/230)*.02))-c.r)*(1-Math.exp(-dt/160));
    const im=o.img(),z=o.z/K;t.save();t.translate(hx-160,hy-494);t.rotate(c.r);t.drawImage(im,-im.width*z/2,o.under?-im.height*z+7:-(o.grip||8)*z,im.width*z,im.height*z);t.restore();o.at=[a.x+(hx-160)*s,a.y+(hy-494)*s-jy]}
   rig.draw(t,P,m=>{m.imageSmoothingQuality='high';m.drawImage(heads[f]||heads[0],X0-160,Y0-172,CW,CH)})};
  if(night){const t=T.g;t.setTransform(1,0,0,1,0,0);t.globalAlpha=1;t.clearRect(0,0,T.w,T.h);put(t,T.w/2,T.h-60);t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='source-atop';t.fillStyle=`rgba(28,34,96,${.2*night})`;t.fillRect(0,0,T.w,T.h);t.globalCompositeOperation='source-over';g.drawImage(T,a.x-T.w/2,a.y-T.h+60-jy)}else put(g,a.x,a.y-jy);g.restore()}}

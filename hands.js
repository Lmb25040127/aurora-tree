const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

export function gestureOf(hand,aspect,pinching=false) {
  const distance=(i,j)=>Math.hypot((hand[i].x-hand[j].x)*aspect, hand[i].y-hand[j].y);
  const palm=Math.max(.01,distance(0,9),distance(5,17));
  const fingers=[8,12,16,20].filter(i=>distance(i,0)>distance(i-2,0)+.17*palm);
  if(!fingers.length && distance(8,0)<1.22*palm) return '握拳';
  if(distance(4,8)<palm*(pinching?.47:.3)) return '捏合';
  if(fingers.length===4 && distance(4,9)>.55*palm) return '张手';
  return '转动';
}

export async function createTracker() {
  const {HandLandmarker,FilesetResolver}=await import('./vision.js');
  const files=await FilesetResolver.forVisionTasks(new URL('.',import.meta.url).href.slice(0,-1));
  return HandLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:new URL('./hands.task',import.meta.url).href,delegate:'CPU'},
    runningMode:'VIDEO',numHands:1,minTrackingConfidence:.55
  });
}

export function setupControls(canvas) {
  const target={active:false,holding:false,spread:0,yaw:0,pitch:0,zoom:1};
  const toggle=document.querySelector('#scatter'),button=document.querySelector('#gesture');
  const video=document.querySelector('video'),status=document.querySelector('output');
  function scatter(open) {
    target.active=true;
    target.spread=Number(open);
    toggle.setAttribute('aria-pressed',String(open));
    toggle.title=open?'聚合成树':'散开星云';
    toggle.setAttribute('aria-label',toggle.title);
  }
  toggle.onclick=()=>scatter(!target.spread);
  document.querySelector('#reset').onclick=()=>{
    scatter(false);
    target.yaw=target.pitch=0;
    target.zoom=1;
    target.reset=true;
  };
  function rotate(dx,dy) {
    target.yaw+=dx;
    target.pitch=clamp(target.pitch+dy,-.46,.46);
  }
  function magnify(factor) {target.zoom=clamp(target.zoom*factor,.58,1.85)}
  const touches=new Map();
  const gap=()=>{
    const [a,b]=touches.values();
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,e);
    target.holding=true;
  };
  canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId);
    if(!prev)return;
    target.active=true;
    const before=touches.size===2?gap():0;
    touches.set(e.pointerId,e);
    if(before)magnify(gap()/before);
    else rotate((e.clientX-prev.clientX)*.011,(e.clientY-prev.clientY)*.004);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    touches.delete(e.pointerId);
    target.holding=touches.size>0;
  };
  canvas.addEventListener('wheel',e=>{
    e.preventDefault(); target.active=true;
    magnify(Math.exp(-e.deltaY*.001));
  },{passive:false});

  let tracker,stream,session=0,last,mode='',candidate='',since=0;
  function handle(hand,now) {
    if(!hand) {
      status.textContent='等待手势';
      target.holding=!!touches.size;
      last=null;
      mode=candidate='';
      return;
    }
    target.holding=target.active=true;
    const pose=gestureOf(hand,video.videoWidth/video.videoHeight,mode==='捏合');
    const x=(hand[5].x+hand[17].x)/2,y=(hand[5].y+hand[17].y)/2;
    if(pose!==candidate){candidate=pose;since=now}
    if(pose!==mode && now-since>95) {
      mode=pose;
      if(mode==='张手') scatter(true);
      if(mode==='握拳') scatter(false);
      status.textContent=mode==='张手'?'张手 · 星云':mode==='握拳'?'握拳 · 聚合':mode;
    }
    if(last && mode===pose && pose===last.pose) {
      if(mode==='捏合') magnify(Math.exp((last.y-y)*3.2));
      else rotate((last.x-x)*6.6,(y-last.y)*1.4);
    }
    last={x,y,pose};
  }
  const label=button.querySelector('span');
  function stop(message='') {
    session++;
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;
    video.srcObject=null;
    video.hidden=true;
    button.setAttribute('aria-pressed','false');
    label.textContent='开启手势';
    handle(null);
    status.textContent=message;
  }
  button.onclick=async()=>{
    if(button.getAttribute('aria-pressed')==='true')return stop();
    const id=++session;
    button.setAttribute('aria-pressed','true');
    label.textContent='关闭手势';
    status.textContent='正在加载手势模型…';
    try {
      tracker??=await createTracker();
      if(id!==session)return;
      status.textContent='等待摄像头授权';
      if(!navigator.mediaDevices?.getUserMedia)return stop('浏览器不支持摄像头');
      const input=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}, audio:false
      });
      if(id!==session)return input.getTracks().forEach(t=>t.stop());
      stream=input;
      input.getVideoTracks()[0].onended=()=>{if(id===session)stop('摄像头已断开')};
      video.srcObject=input;
      await video.play();
      if(id!==session)return;
      video.hidden=false;
      let previous=-1, tick=-100;
      function scan(now) {
        if(id!==session)return;
        if(now-tick>=54 && video.readyState>=2 && previous!==video.currentTime) {
          previous=video.currentTime;tick=now;
          try { handle(tracker.detectForVideo(video,now).landmarks[0],now) }
          catch {return stop('识别中断，请重试')}
        }
        requestAnimationFrame(scan);
      }
      requestAnimationFrame(scan);
    } catch(error) {
      if(id!==session)return;
      stop(({NotAllowedError:'未获摄像头权限',NotFoundError:'未找到摄像头',
        NotReadableError:'摄像头被占用'})[error.name] || (tracker?'摄像头无法启动':'模型加载失败'));
    }
  };
  addEventListener('pagehide',stopOnExit);
  function stopOnExit(){stop();tracker?.close();tracker=null}
  return target;
}

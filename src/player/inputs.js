function notice(s){msg=s;until=time+1.5}
function clearInputs(){
 keys.clear();fire=precision=false
 yawLeft=0;desiredTilt=tilt;desiredZoom=zoom
 motionAxes.forEach(a=>{a.sum=0;a.last=0})
}
function release(){
 clearInputs();lockEpoch++;lockPending=false;hadLock=false
 if(locked())document.exitPointerLock()
}

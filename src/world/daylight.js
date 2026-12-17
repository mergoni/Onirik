// Simulation time advances only during play. Changing duration preserves phase.
const maxCycleMinutes=60
let cycleMinutes=3,worldHours=7.25
try{const saved=Number(localStorage.getItem('onirik.cycle'));if(saved>=1&&saved<=maxCycleMinutes)cycleMinutes=saved}catch{}
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function skyState(hour){
 const angle=(hour-6)*pi/12,e=sin(angle),x=cos(angle)
 const light=smooth(-.29,.28,e),warm=1-smooth(.035,.35,Math.abs(e-.035))
 const disk=[x*.48+e*.88*.6,-x*.88+e*.48*.6,e*.8]
 const minute=Math.floor(hour*60+1e-7)%1440
 const text=[Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':')
 const phase=hour<5||hour>=19.5?'Noche':hour<7.5?'Alba':hour<16.5?'Día':'Ocaso'
 return {light,warm,disk,solar:Math.pow(e>1e-8?e:0,.8),phase,text}
}
let skyNow=skyState(worldHours),manualLight=null,lampFade=0
const lightRequested=()=>manualLight??(skyNow.light<.48)
const headlights=()=>lightRequested()&&!service&&batteryIndex>=0&&energy>0&&hp>0
const solarRate=()=>batteryIndex<0?0:batteries[batteryIndex].rate*skyNow.solar*wing
const day=()=>skyNow.light>.5
function cycleSetting(body){
 const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
 label.textContent='Duración del ciclo día y noche'
 input.type='range';input.min=1;input.max=maxCycleMinutes;input.step=1;input.value=cycleMinutes
 out.textContent=cycleMinutes===60?'1 hora':cycleMinutes+' min'
 input.oninput=()=>{cycleMinutes=+input.value;out.textContent=cycleMinutes===60?'1 hora':cycleMinutes+' min';try{localStorage.setItem('onirik.cycle',cycleMinutes)}catch{}}
 label.append(out,input);body.prepend(label)
}

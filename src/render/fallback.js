function oval(x,y,a,b,color,rot=0){g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,rot,0,2*pi);g.fill()}
function box(x,y,w,h,color,r=3){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function poly(color,...a){g.fillStyle=color;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()}

function robot(bad){
 let accent=bad?'#ff6d59':'#ffbd46',shell=bad?'#b43e47':'#eaf5fa',dark='#172c42',step=!bad&&walking?sin(time*18)*4:0
 if(!bad&&wing>.01){box(-12,-1,24,12*wing,'#314ca1');box(-1,-1,2,12*wing,'#76bbee')}

 for(let k of [-1,1]){
 box(k*9-6,-12+k*step,12,14,dark,5);box(k*9-5,-11+k*step,10,7,shell)
 box(k*17-5,-26-k*step,10,17,dark,5);box(k*17-5,-28-k*step,10,12,accent,5)}
 box(-14,-30,28,20,dark,7);box(-12,-29,24,16,shell,5);box(-6,-21,12,5,accent)
 box(8,-56,3,10,dark);oval(10,-56,3,3,accent)
 box(-20,-48,40,27,dark,10);box(-19,-50,38,26,shell,10);box(-15,-44,30,16,'#102437',7)
 for(let k of [-1,1])oval(k*6,-36,2.6,4,bad?'#ff7954':'#67fff5',bad?k*.6:0)
 if(bad){box(-21,-68,42,5,dark);box(-21,-68,42*life/100,5,'#ff705d')}
}

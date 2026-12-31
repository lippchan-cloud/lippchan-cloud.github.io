// Short percussive layers. Envelopes run on the audio clock even through a hit stop.
let wind
export function combatSound(ctx,kind,data){
 const now=ctx.currentTime
 const tone=(from,to,length,vol,wave='sine',delay=0)=>{
  const t=now+delay,source=ctx.createOscillator(),env=ctx.createGain()
  source.type=wave;source.frequency.setValueAtTime(from,t)
  source.frequency.exponentialRampToValueAtTime(to,t+length)
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+.004)
  env.gain.exponentialRampToValueAtTime(.0001,t+length)
  source.connect(env).connect(ctx.destination);source.start(t);source.stop(t+length+.01)
 }
 const noise=(from,to,length,vol,attack=.007,delay=0)=>{
  if(!wind){
   wind=ctx.createBuffer(1,Math.round(ctx.sampleRate*.7),ctx.sampleRate)
   const samples=wind.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
  const t=now+delay,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain()
  source.buffer=wind;filter.type='bandpass';filter.Q.value=.9
  filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+length)
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+attack)
  env.gain.exponentialRampToValueAtTime(.0001,t+length)
  source.connect(filter).connect(env).connect(ctx.destination);source.start(t,Math.random()*.09);source.stop(t+length+.01)
 }
 switch(kind){
 case 'draw':noise(400,2100,.095,.065,.048);break
 case 'slash':
  noise([2900,1600,3800][data.style],220,.22,data.style===2?.33:.24,.013)
  tone(970+data.style*220,310,.17,.025,'triangle')
  break
 case 'hit':
  noise(5300,420,.085,.12)
  tone(220,52,.1,.095)
  if(data.crit||data.knock>22){tone(1980,1470,.29,.04);tone(115,43,.22,.13)}
  break
 case 'hurt':noise(1600,120,.22,.21);tone(135,39,.27,.15,'triangle');break
 case 'evade':noise(4800,680,.27,.17);tone(1240,2100,.21,.036);break
 case 'counter':noise(1350,140,.18,.16);break
 case 'arrow':noise(4000,850,.12,.12);break
 case 'charge':tone(99,284,.61,.05,'triangle');noise(450,1900,.55,.105,.37);break
 case 'cast':
  if(data.id==='dash'||data.id==='jump')noise(1940,245,.36,.26,.032)
  if(data.id==='jump')tone(180,810,.32,.025)
  break
 case 'land':case 'enemy':case 'fire':
  noise(2200,120,.34,.21);tone(142,32,.36,.14);noise(3400,720,.19,.064,.012,.06);break
 case 'bolt':noise(6300,720,.13,.16);noise(4300,240,.19,.15,.02,.04);break
 case 'frost':tone(2200,2490,.35,.019);noise(5400,2400,.41,.083,.09);break
 case 'array':noise(3300,140,.58,.3,.08);tone(125,45,.58,.18);tone(1300,1100,.42,.04);break
 case 'drain':noise(280,3900,.25,.32,.098);tone(330,49,.31,.13,'triangle');break
 case 'pick':tone(910,1430,.11,.019);break
 case 'learn':tone(460,1290,.35,.065);break
 case 'boss':tone(120,34,.54,.15);noise(130,540,.49,.17,.16);break
 }
}

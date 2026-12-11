/* Optional, quiet procedural effects. No downloads and no autoplay. */
export class Soundscape {
  enabled=false;
  async enable(value){
    this.enabled=Boolean(value);
    if(!this.enabled)return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){this.enabled=false;return;}
    this.context??=new Context();
    await this.context.resume();
  }
  tone(frequency=190,duration=.12){
    if(!this.enabled||!this.context||document.hidden)return;
    const c=this.context,osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime;
    osc.type='sine';osc.frequency.setValueAtTime(frequency,now);
    osc.frequency.exponentialRampToValueAtTime(frequency*.7,now+duration);
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.035,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(gain);gain.connect(c.destination);osc.start();osc.stop(now+duration+.01);
  }
  state(state){
    if(state==='docked')this.tone(150,.3);
    else if(state==='disembarking')this.tone(320,.12);
    else if(state==='launching')this.tone(90,.5);
    else if(state==='approaching')this.tone(230,.35);
  }
  dispose(){this.context?.close();}
}

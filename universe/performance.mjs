// Continuous, bounded resolution adaptation. No device-name or UA guessing.
export class AdaptiveResolution {
  constructor(){this.level=0;this.window=[];this.elapsed=0;this.slowWindows=0;}
  get ratio(){return [1.35,1,.85,.75][this.level];}
  resetWindow(){this.window=[];this.elapsed=0;this.slowWindows=0;}
  observe(ms){
    if(!Number.isFinite(ms)||ms<=0)return false;
    // A long active frame still counts. Visibility changes reset the window.
    this.window.push(ms);this.elapsed+=ms;
    if(this.elapsed<2000||this.window.length<8)return false;
    const average=this.elapsed/this.window.length;
    const slow=this.window.filter(value=>value>20).length/this.window.length;
    this.slowWindows=average>20&&slow>=.2?this.slowWindows+1:0;
    this.window=[];this.elapsed=0;
    // Two slow windows avoid reacting to a single compilation/GC stall.
    if(this.slowWindows>=2&&this.level<3){this.level++;this.slowWindows=0;return true;}
    return false;
  }
}

// ===== SOM: tudo sintetizado, sem arquivos =====
const Som = {
  ctx:null, on:true, step:0, next:0,
  start(){ if(!this.ctx){ try{ this.ctx=new (window.AudioContext||window.webkitAudioContext)(); this.next=this.ctx.currentTime+.2; }catch(e){ return; } } this.ctx.resume().catch(()=>{}); },
  tone(f,d,type='square',v=.04,at=0,to){
    if(!this.ctx||!this.on) return;
    const t=Math.max(this.ctx.currentTime,at||0), o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t+d);
  },
  seq(notes,gap=.08,type='square',v=.035){ if(this.ctx) notes.forEach((n,i)=>this.tone(n,gap*1.8,type,v,this.ctx.currentTime+i*gap)); },
  play(n){
    ({ till:()=>this.tone(150,.12,'triangle',.16,0,70), water:()=>this.seq([900,760,820,640],.05,'sine',.04), chop:()=>this.tone(210,.09,'square',.06,0,80),
       plant:()=>this.seq([330,440],.06,'triangle',.09), pick:()=>this.seq([523,784],.07), coin:()=>this.seq([988,1319],.08), no:()=>this.tone(160,.14,'square',.03,0,120),
       quest:()=>this.seq([523,659,784,1047],.1), sleep:()=>this.seq([659,523,440,330],.22,'triangle',.08), moo:()=>this.tone(165,.5,'sawtooth',.03,0,110), hen:()=>this.seq([700,900,650],.06), step:()=>this.tone(95+Math.random()*25,.04,'triangle',.035), door:()=>this.seq([220,165],.09,'triangle',.1), sel:()=>this.tone(620,.04,'square',.02)
    })[n]?.();
  },
  music(){
    if(!this.ctx||!this.on||document.hidden) { if(this.ctx) this.next=this.ctx.currentTime+.1; return; }
    const mel=[392,0,523,0,587,523,440,0,392,0,330,0,392,0,0,0, 440,0,523,0,659,587,523,0,587,0,440,0,392,0,0,0], bass=[131,165,175,131,175,165,147,98];
    while(this.next<this.ctx.currentTime+.4){
      const i=this.step++%64, m=mel[i%32];
      if(m && !(i>=32 && i%4===2)) this.tone(i>=32?m*1.5:m,.5,'triangle',.028,this.next);
      if(i%4===0) this.tone(bass[(i>>2)%8],.9,'sine',.05,this.next);
      this.next+=.3;
    }
  }
};

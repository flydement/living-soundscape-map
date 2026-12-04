(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))n(a);new MutationObserver(a=>{for(const r of a)if(r.type==="childList")for(const c of r.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&n(c)}).observe(document,{childList:!0,subtree:!0});function e(a){const r={};return a.integrity&&(r.integrity=a.integrity),a.referrerPolicy&&(r.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?r.credentials="include":a.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(a){if(a.ep)return;a.ep=!0;const r=e(a);fetch(a.href,r)}})();const fe=new Set(["map","mixer","scenes","focus","collect"]);function ve(s=window.location.hash){const t=s.replace(/^#\/?/,"").trim(),[e,n=""]=t.split("?"),a=(e||"map").toLowerCase();return{route:fe.has(a)?a:"map",params:new URLSearchParams(n)}}function $(s,t){const e=new URLSearchParams;t&&Object.entries(t).forEach(([r,c])=>{e.set(r,String(c))});const n=e.toString(),a=`#/${s}${n?`?${n}`:""}`;window.location.hash!==a?window.location.hash=a:window.dispatchEvent(new HashChangeEvent("hashchange"))}function le(s,t){const e=new URL(window.location.href);e.search="";const n=t?new URLSearchParams(t).toString():"";return e.hash=`#/${s}${n?`?${n}`:""}`,e.toString()}class ye{ctx=null;masterBus=null;warmthFilter=null;masterGain=null;muteGain=null;compressor=null;analyser=null;noiseBuffers=null;tracks=new Map;customBuffers=new Map;customSources=new Map;masterVolume=.8;warmthAmount=0;isMuted=!1;timeDomainBuffer=null;frequencyBuffer=null;async ensureContext(){if(!this.ctx){const t=window.AudioContext||window.webkitAudioContext;if(!t)throw new Error("当前浏览器不支持 Web Audio API，请更换现代浏览器体验");this.ctx=new t,this.masterBus=this.ctx.createGain(),this.masterBus.gain.value=1,this.warmthFilter=this.ctx.createBiquadFilter(),this.warmthFilter.type="lowpass",this.warmthFilter.frequency.value=this._warmthToHz(this.warmthAmount),this.warmthFilter.Q.value=.65,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.masterVolume,this.muteGain=this.ctx.createGain(),this.muteGain.gain.value=this.isMuted?0:1,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=18,this.compressor.ratio.value=3.5,this.compressor.attack.value=.008,this.compressor.release.value=.22,this.analyser=this.ctx.createAnalyser(),this.analyser.fftSize=2048,this.analyser.smoothingTimeConstant=.82,this.masterBus.connect(this.warmthFilter),this.warmthFilter.connect(this.masterGain),this.masterGain.connect(this.muteGain),this.muteGain.connect(this.compressor),this.compressor.connect(this.analyser),this.analyser.connect(this.ctx.destination),this.timeDomainBuffer=new Uint8Array(new ArrayBuffer(this.analyser.fftSize)),this.frequencyBuffer=new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount)),this.noiseBuffers=this._createNoiseBuffers(this.ctx)}return this.ctx.state==="suspended"&&await this.ctx.resume(),this.ctx}_warmthToHz(t){const e=Math.max(0,Math.min(1,t));return Math.round(18e3*Math.pow(1500/18e3,e))}_createNoiseBuffers(t){const e=t.sampleRate,a=e*5,r=Math.floor(e*.15),c=h=>{const v=t.createBuffer(2,a,e);for(let u=0;u<2;u++){const i=v.getChannelData(u);h(i,a);for(let l=0;l<r;l++){const y=l/r,g=a-r+l;i[g]=i[g]*(1-y)+i[l]*y}}return v},m=c((h,v)=>{for(let u=0;u<v;u++)h[u]=Math.random()*2-1}),o=c((h,v)=>{let u=0,i=0,l=0,y=0,g=0,f=0,b=0;for(let w=0;w<v;w++){const x=Math.random()*2-1;u=.99886*u+x*.0555179,i=.99332*i+x*.0750759,l=.969*l+x*.153852,y=.8665*y+x*.3104856,g=.55*g+x*.5329522,f=-.7616*f-x*.016898;const k=(u+i+l+y+g+f+b+x*.5362)*.11;b=x*.115926,h[w]=Math.max(-1,Math.min(1,k))}}),d=c((h,v)=>{let u=0;for(let i=0;i<v;i++){const l=Math.random()*2-1;u=(u+.02*l)/1.02,h[i]=Math.max(-1,Math.min(1,u*3.2))}});return{white:m,pink:o,brown:d}}_loopNoise(t,e=1){const a=this.ctx.createBufferSource();return a.buffer=this.noiseBuffers[t],a.loop=!0,a.playbackRate.value=e,a}_createPanner(t=0){if(!this.ctx||typeof this.ctx.createStereoPanner!="function")return null;const e=this.ctx.createStereoPanner();return e.pan.value=Math.max(-1,Math.min(1,t)),e}registerCustomAudio(t,e){this.customSources.set(t,e),this.customBuffers.delete(t)}removeCustomTrack(t){this.stopTrack(t),this.customSources.delete(t),this.customBuffers.delete(t)}async _getCustomBuffer(t){const e=this.customBuffers.get(t);if(e)return e;const n=this.customSources.get(t);if(!n)throw new Error(`找不到自定义音频资源：${t}`);const a=await this.ensureContext();let r;n instanceof Blob?r=await n.arrayBuffer():r=await(await fetch(n)).arrayBuffer();const c=await a.decodeAudioData(r.slice(0));return this.customBuffers.set(t,c),c}async setTrackState(t,e,n=.6,a=0){const r=Math.max(0,Math.min(1,Number(n)||0)),c=Math.max(-1,Math.min(1,Number(a)||0));if(!e||r<=.001){this.stopTrack(t);return}const m=await this.ensureContext();this.masterGain&&this.masterGain.gain.value<.005&&this.masterVolume>0&&(this.masterGain.gain.cancelScheduledValues(m.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,m.currentTime,.12));const o=this.tracks.get(t);if(o&&o.active){o.volume=r,o.pan=c,o.gainNode.gain.setTargetAtTime(r,m.currentTime,.08),o.panNode&&o.panNode.pan.setTargetAtTime(c,m.currentTime,.08);return}const d=m.createGain();d.gain.setValueAtTime(1e-4,m.currentTime);const h=this._createPanner(c);h?(d.connect(h),h.connect(this.masterBus)):d.connect(this.masterBus);let v=null;if(this.customSources.has(t)?v=await this._buildCustomTrack(t,d):v=this._buildProceduralTrack(t,d),!v){d.disconnect(),h?.disconnect();return}d.gain.setTargetAtTime(r,m.currentTime,.24),this.tracks.set(t,{active:!0,volume:r,pan:c,gainNode:d,panNode:h,stopFn:v})}setTrackPan(t,e){const n=this.tracks.get(t);if(!n||!this.ctx)return;const a=Math.max(-1,Math.min(1,e));n.pan=a,n.panNode&&n.panNode.pan.setTargetAtTime(a,this.ctx.currentTime,.06)}stopTrack(t){const e=this.tracks.get(t);if(!e)return;this.tracks.delete(t);const{gainNode:n,panNode:a,stopFn:r}=e;if(this.ctx){const c=this.ctx.currentTime;try{n.gain.cancelScheduledValues(c),n.gain.setTargetAtTime(1e-4,c,.11)}catch{}window.setTimeout(()=>{try{r()}catch{}try{n.disconnect(),a?.disconnect()}catch{}},380)}else r()}stopAll(){for(const t of Array.from(this.tracks.keys()))this.stopTrack(t)}setMasterVolume(t){this.masterVolume=Math.max(0,Math.min(1,Number(t)||0)),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,this.ctx.currentTime,.06))}setWarmth(t){this.warmthAmount=Math.max(0,Math.min(1,Number(t)||0)),this.ctx&&this.warmthFilter&&this.warmthFilter.frequency.setTargetAtTime(this._warmthToHz(this.warmthAmount),this.ctx.currentTime,.12)}setMuted(t){this.isMuted=!!t,this.ctx&&this.muteGain&&(this.muteGain.gain.cancelScheduledValues(this.ctx.currentTime),this.muteGain.gain.setTargetAtTime(this.isMuted?0:1,this.ctx.currentTime,.08))}fadeOutAndStop(t=6,e){if(!this.ctx||!this.masterGain||this.tracks.size===0){this.stopAll(),e?.();return}const n=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(n),this.masterGain.gain.setValueAtTime(Math.max(.001,this.masterGain.gain.value),n),this.masterGain.gain.exponentialRampToValueAtTime(1e-4,n+t),window.setTimeout(()=>{this.stopAll(),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setValueAtTime(this.masterVolume,this.ctx.currentTime)),e?.()},t*1e3+250)}getActiveCount(){return this.tracks.size}getVisualizerData(){if(!this.analyser||!this.timeDomainBuffer||!this.frequencyBuffer)return{timeDomain:null,frequency:null,db:-1/0,rms:0};this.analyser.getByteTimeDomainData(this.timeDomainBuffer),this.analyser.getByteFrequencyData(this.frequencyBuffer);let t=0;const e=this.timeDomainBuffer.length;for(let r=0;r<e;r++){const c=(this.timeDomainBuffer[r]-128)/128;t+=c*c}const n=Math.sqrt(t/e),a=n>2e-4?20*Math.log10(n):-1/0;return{timeDomain:this.timeDomainBuffer,frequency:this.frequencyBuffer,db:a,rms:n}}async _buildCustomTrack(t,e){const n=await this._getCustomBuffer(t),a=this.ctx,r=a.createBufferSource();r.buffer=n,r.loop=!0;const c=a.createBiquadFilter();c.type="lowpass",c.frequency.value=12e3;const m=a.createGain();return m.gain.value=.85,r.connect(c),c.connect(m),m.connect(e),r.start(),()=>this._disposeNodes([r,c,m])}_buildProceduralTrack(t,e){switch(t){case"balcony-rain":return this._synthBalconyRain(e);case"breakfast-steam":return this._synthBreakfastSteam(e);case"late-subway":return this._synthLateSubway(e);case"afternoon-fan":return this._synthAfternoonFan(e);case"winter-hearth":return this._synthWinterHearth(e);case"library-clock":return this._synthLibraryClock(e);case"dusk-river":return this._synthDuskRiver(e);case"midnight-konbini":return this._synthMidnightKonbini(e);case"forest-breeze":return this._synthForestBreeze(e);case"vinyl-study":return this._synthVinylStudy(e);default:return null}}_synthBalconyRain(t){const e=this.ctx,n=[];let a=!0,r=null;const c=this._loopNoise("pink",1),m=e.createBiquadFilter();m.type="highpass",m.frequency.value=260;const o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=1250,o.Q.value=.52;const d=e.createGain();d.gain.value=.34,c.connect(m),m.connect(o),o.connect(d),d.connect(t),c.start(),n.push(c,m,o,d);const h=this._loopNoise("brown",.9),v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=230;const u=e.createGain();u.gain.value=.22,h.connect(v),v.connect(u),u.connect(t),h.start(),n.push(h,v,u);const i=()=>{if(!a||!this.ctx)return;const l=e.currentTime,y=e.createOscillator(),g=e.createGain(),f=e.createBiquadFilter(),b=this._createPanner((Math.random()*2-1)*.72),w=480+Math.random()*1250;y.type="sine",y.frequency.setValueAtTime(w*1.18,l),y.frequency.exponentialRampToValueAtTime(w,l+.032),f.type="bandpass",f.frequency.value=w,f.Q.value=2.4;const x=.025+Math.random()*.055,k=.035+Math.random()*.055;g.gain.setValueAtTime(1e-4,l),g.gain.linearRampToValueAtTime(x,l+.003),g.gain.exponentialRampToValueAtTime(1e-4,l+k),y.connect(f),f.connect(g),b?(g.connect(b),b.connect(t)):g.connect(t),y.start(l),y.stop(l+k+.02),r=window.setTimeout(i,75+Math.random()*290)};return i(),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_synthBreakfastSteam(t){const e=this.ctx,n=[];let a=!0,r=null;const c=this._loopNoise("pink",1.12),m=e.createBiquadFilter();m.type="bandpass",m.frequency.value=1680,m.Q.value=.85;const o=e.createGain();o.gain.value=.19;const d=e.createOscillator();d.type="sine",d.frequency.value=.21;const h=e.createGain();h.gain.value=.065,d.connect(h),h.connect(o.gain),c.connect(m),m.connect(o),o.connect(t),c.start(),d.start(),n.push(c,m,o,d,h);const v=this._loopNoise("brown",1),u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=310,u.Q.value=.75;const i=e.createGain();i.gain.value=.26,v.connect(u),u.connect(i),i.connect(t),v.start(),n.push(v,u,i);const l=(g=0)=>{if(!a||!this.ctx)return;const f=e.currentTime+g,b=2250+Math.random()*1450,w=this._createPanner((Math.random()*2-1)*.65),x=w||t;w&&w.connect(t),[1,1.52].forEach((k,T)=>{const q=e.createOscillator(),A=e.createGain();q.type="sine",q.frequency.setValueAtTime(b*k,f);const C=(T===0?.032:.015)*(.65+Math.random()*.5),E=T===0?.14:.09;A.gain.setValueAtTime(1e-4,f),A.gain.linearRampToValueAtTime(C,f+.0025),A.gain.exponentialRampToValueAtTime(1e-4,f+E),q.connect(A),A.connect(x),q.start(f),q.stop(f+E+.02)})},y=()=>{a&&(l(0),Math.random()<.42&&l(.14+Math.random()*.12),r=window.setTimeout(y,2400+Math.random()*4400))};return r=window.setTimeout(y,900),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_synthLateSubway(t){const e=this.ctx,n=[];let a=!0,r=null;const c=this._loopNoise("brown",.85),m=e.createBiquadFilter();m.type="lowpass",m.frequency.value=160,m.Q.value=1.2;const o=e.createGain();o.gain.value=.42,c.connect(m),m.connect(o),o.connect(t),c.start(),n.push(c,m,o);const d=e.createOscillator();d.type="sine",d.frequency.value=57;const h=e.createOscillator();h.type="triangle",h.frequency.value=114;const v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=180;const u=e.createGain();u.gain.value=.055,d.connect(v),h.connect(v),v.connect(u),u.connect(t),d.start(),h.start(),n.push(d,h,v,u);const i=this._loopNoise("pink",1),l=e.createBiquadFilter();l.type="bandpass",l.frequency.value=390,l.Q.value=1.25;const y=e.createOscillator();y.type="sine",y.frequency.value=.085;const g=e.createGain();g.gain.value=145,y.connect(g),g.connect(l.frequency);const f=e.createGain();f.gain.value=.16,i.connect(l),l.connect(f),f.connect(t),i.start(),y.start(),n.push(i,l,y,g,f);const b=(x,k)=>{if(!a||!this.ctx)return;const T=e.currentTime+x,q=e.createOscillator(),A=e.createGain();q.type="triangle",q.frequency.setValueAtTime(140*k,T),q.frequency.exponentialRampToValueAtTime(52*k,T+.075),A.gain.setValueAtTime(1e-4,T),A.gain.linearRampToValueAtTime(.14,T+.006),A.gain.exponentialRampToValueAtTime(1e-4,T+.09);const C=e.createBiquadFilter();C.type="lowpass",C.frequency.value=320,q.connect(C),C.connect(A),A.connect(t),q.start(T),q.stop(T+.11)},w=()=>{if(a){if(b(0,1),b(.165,.92),Math.random()<.25&&this.ctx){const x=e.currentTime,k=e.createOscillator(),T=e.createGain();k.type="sine",k.frequency.setValueAtTime(470+Math.random()*80,x),k.frequency.linearRampToValueAtTime(430+Math.random()*50,x+1.8),T.gain.setValueAtTime(1e-4,x),T.gain.linearRampToValueAtTime(.012,x+.65),T.gain.exponentialRampToValueAtTime(1e-4,x+1.85),k.connect(T),T.connect(t),k.start(x),k.stop(x+1.9)}r=window.setTimeout(w,1320+Math.random()*190)}};return w(),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_synthAfternoonFan(t){const e=this.ctx,n=[],a=this._loopNoise("brown",1.05),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=265;const c=e.createOscillator();c.type="sine",c.frequency.value=96;const m=e.createGain();m.gain.value=.04;const o=e.createGain();o.gain.value=.34;const d=e.createOscillator();d.type="sine",d.frequency.value=5.6;const h=e.createGain();h.gain.value=.04,d.connect(h),h.connect(o.gain);const v=this._createPanner(0),u=e.createOscillator();u.type="sine",u.frequency.value=.135;const i=e.createGain();i.gain.value=.58,v&&(u.connect(i),i.connect(v.pan));const l=e.createGain();l.gain.value=.06,u.connect(l),l.connect(o.gain),a.connect(r),r.connect(o),c.connect(m),m.connect(o),v?(o.connect(v),v.connect(t),n.push(v)):o.connect(t),a.start(),c.start(),d.start(),u.start(),n.push(a,r,c,m,o,d,h,u,i,l);const y=this._loopNoise("white",1),g=e.createBiquadFilter();g.type="bandpass",g.frequency.value=4650,g.Q.value=5.2;const f=e.createBiquadFilter();f.type="bandpass",f.frequency.value=5950,f.Q.value=6;const b=e.createGain();b.gain.value=.032;const w=e.createOscillator();w.frequency.value=13.5;const x=e.createGain();x.gain.value=.011,w.connect(x),x.connect(b.gain);const k=e.createOscillator();k.frequency.value=.17;const T=e.createGain();return T.gain.value=.018,k.connect(T),T.connect(b.gain),y.connect(g),y.connect(f),g.connect(b),f.connect(b),b.connect(t),y.start(),w.start(),k.start(),n.push(y,g,f,b,w,x,k,T),()=>this._disposeNodes(n)}_synthWinterHearth(t){const e=this.ctx,n=[];let a=!0,r=null;const c=this._loopNoise("brown",.88),m=e.createBiquadFilter();m.type="lowpass",m.frequency.value=148;const o=e.createGain();o.gain.value=.4;const d=e.createOscillator();d.frequency.value=.48;const h=e.createGain();h.gain.value=.09,d.connect(h),h.connect(o.gain),c.connect(m),m.connect(o),o.connect(t),c.start(),d.start(),n.push(c,m,o,d,h);const v=this._loopNoise("pink",1),u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=460,u.Q.value=.85;const i=e.createGain();i.gain.value=.13,v.connect(u),u.connect(i),i.connect(t),v.start(),n.push(v,u,i);const l=()=>{if(!a||!this.ctx)return;const y=e.currentTime,g=Math.random()<.22,f=e.createBufferSource();f.buffer=this.noiseBuffers.white;const b=Math.random()*3.5,w=e.createBiquadFilter();w.type="bandpass",w.frequency.value=g?650+Math.random()*450:2300+Math.random()*3200,w.Q.value=g?2.2:1.8;const x=e.createGain(),k=g?.14+Math.random()*.14:.08+Math.random()*.16,T=g?.028:.007+Math.random()*.011;x.gain.setValueAtTime(1e-4,y),x.gain.linearRampToValueAtTime(k,y+.0012),x.gain.exponentialRampToValueAtTime(1e-4,y+T);const q=this._createPanner((Math.random()*2-1)*.65);f.connect(w),w.connect(x),q?(x.connect(q),q.connect(t)):x.connect(t),f.start(y,b,T+.015),r=window.setTimeout(l,90+Math.random()*560)};return l(),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_synthLibraryClock(t){const e=this.ctx,n=[];let a=!0,r=null,c=null,m=!0;const o=this._loopNoise("pink",.92),d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=310;const h=e.createGain();h.gain.value=.075,o.connect(d),d.connect(h),h.connect(t),o.start(),n.push(o,d,h);const v=()=>{if(!a||!this.ctx)return;const i=e.currentTime,l=m?840:655;m=!m;const y=e.createBufferSource();y.buffer=this.noiseBuffers.pink;const g=e.createBiquadFilter();g.type="bandpass",g.frequency.value=l,g.Q.value=4.5;const f=e.createGain();f.gain.setValueAtTime(1e-4,i),f.gain.linearRampToValueAtTime(.22,i+.0025),f.gain.exponentialRampToValueAtTime(1e-4,i+.042);const b=e.createOscillator();b.type="sine",b.frequency.setValueAtTime(l*.95,i),b.frequency.exponentialRampToValueAtTime(l*.72,i+.032);const w=e.createGain();w.gain.setValueAtTime(1e-4,i),w.gain.linearRampToValueAtTime(.055,i+.002),w.gain.exponentialRampToValueAtTime(1e-4,i+.036);const x=this._createPanner(m?-.14:.14),k=x||t;x&&x.connect(t),y.connect(g),g.connect(f),f.connect(k),b.connect(w),w.connect(k),y.start(i,Math.random()*2.5,.06),b.start(i),b.stop(i+.05)};v(),r=window.setInterval(v,1e3);const u=()=>{if(!a||!this.ctx)return;const i=e.currentTime,l=.28+Math.random()*.16,y=e.createBufferSource();y.buffer=this.noiseBuffers.pink;const g=e.createBiquadFilter();g.type="bandpass",g.frequency.setValueAtTime(920,i),g.frequency.exponentialRampToValueAtTime(2400,i+l*.55),g.frequency.exponentialRampToValueAtTime(1100,i+l),g.Q.value=1.6;const f=e.createGain();f.gain.setValueAtTime(1e-4,i),f.gain.linearRampToValueAtTime(.11,i+l*.42),f.gain.exponentialRampToValueAtTime(1e-4,i+l);const b=this._createPanner((Math.random()*2-1)*.45);y.connect(g),g.connect(f),b?(f.connect(b),b.connect(t)):f.connect(t),y.start(i,Math.random()*2.8,l+.04),c=window.setTimeout(u,4800+Math.random()*6800)};return c=window.setTimeout(u,2600),()=>{a=!1,r&&window.clearInterval(r),c&&window.clearTimeout(c),this._disposeNodes(n)}}_synthDuskRiver(t){const e=this.ctx,n=[],a=this._loopNoise("pink",1),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=620;const c=e.createGain();c.gain.value=.24;const m=e.createOscillator();m.frequency.value=.105;const o=e.createGain();o.gain.value=380,m.connect(o),o.connect(r.frequency);const d=e.createGain();d.gain.value=.13,m.connect(d),d.connect(c.gain),a.connect(r),r.connect(c),c.connect(t),a.start(),m.start(),n.push(a,r,c,m,o,d);const h=this._loopNoise("white",.96),v=e.createBiquadFilter();v.type="bandpass",v.frequency.value=820;const u=e.createGain();u.gain.value=.065;const i=e.createOscillator();i.frequency.value=.072;const l=e.createGain();l.gain.value=.048,i.connect(l),l.connect(u.gain),h.connect(v),v.connect(u),u.connect(t),h.start(),i.start(),n.push(h,v,u,i,l);const y=this._loopNoise("brown",.8),g=e.createBiquadFilter();g.type="lowpass",g.frequency.value=135;const f=e.createGain();return f.gain.value=.2,y.connect(g),g.connect(f),f.connect(t),y.start(),n.push(y,g,f),()=>this._disposeNodes(n)}_synthMidnightKonbini(t){const e=this.ctx,n=[];let a=!0,r=null;const c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=260,c.connect(t),n.push(c),[{freq:60,gain:.075,type:"sine"},{freq:120,gain:.036,type:"sine"},{freq:180,gain:.014,type:"triangle"}].forEach(u=>{const i=e.createOscillator(),l=e.createGain();i.type=u.type,i.frequency.value=u.freq,l.gain.value=u.gain,i.connect(l),l.connect(c),i.start(),n.push(i,l)});const o=this._loopNoise("pink",1),d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=420;const h=e.createGain();h.gain.value=.095,o.connect(d),d.connect(h),h.connect(t),o.start(),n.push(o,d,h);const v=()=>{if(!a||!this.ctx)return;const u=e.currentTime,i=[659.25,523.25,392,523.25],l=e.createBiquadFilter();l.type="lowpass",l.frequency.value=1950;const y=this._createPanner(.28);y?(l.connect(y),y.connect(t)):l.connect(t),i.forEach((g,f)=>{const b=u+f*.27,w=e.createOscillator(),x=e.createGain();w.type="sine",w.frequency.setValueAtTime(g,b),x.gain.setValueAtTime(1e-4,b),x.gain.linearRampToValueAtTime(.036,b+.015),x.gain.exponentialRampToValueAtTime(1e-4,b+.72),w.connect(x),x.connect(l),w.start(b),w.stop(b+.78)}),r=window.setTimeout(v,11500+Math.random()*9500)};return r=window.setTimeout(v,3200),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_synthForestBreeze(t){const e=this.ctx,n=[];let a=!0,r=null;const c=this._loopNoise("pink",1.04),m=e.createBiquadFilter();m.type="bandpass",m.frequency.value=680,m.Q.value=.7;const o=e.createGain();o.gain.value=.22;const d=e.createOscillator();d.frequency.value=.12;const h=e.createGain();h.gain.value=340,d.connect(h),h.connect(m.frequency);const v=e.createGain();v.gain.value=.09,d.connect(v),v.connect(o.gain),c.connect(m),m.connect(o),o.connect(t),c.start(),d.start(),n.push(c,m,o,d,h,v);const u=()=>{if(!a||!this.ctx)return;const i=e.currentTime,l=this._createPanner((Math.random()*2-1)*.75),y=l||t;l&&l.connect(t);const g=2400+Math.random()*900,f=Math.random()<.55?2:3;for(let b=0;b<f;b++){const w=i+b*.19,x=e.createOscillator(),k=e.createGain();x.type="sine",x.frequency.setValueAtTime(g*(1+b*.08),w),x.frequency.exponentialRampToValueAtTime(g*(1.24-b*.04),w+.08),x.frequency.exponentialRampToValueAtTime(g*.94,w+.15),k.gain.setValueAtTime(1e-4,w),k.gain.linearRampToValueAtTime(.024,w+.02),k.gain.exponentialRampToValueAtTime(1e-4,w+.16),x.connect(k),k.connect(y),x.start(w),x.stop(w+.18)}r=window.setTimeout(u,3600+Math.random()*5800)};return r=window.setTimeout(u,1400),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_synthVinylStudy(t){const e=this.ctx,n=[];let a=!0,r=null;const c=this._loopNoise("pink",.96),m=e.createBiquadFilter();m.type="highpass",m.frequency.value=950;const o=e.createBiquadFilter();o.type="lowpass",o.frequency.value=5400;const d=e.createGain();d.gain.value=.11,c.connect(m),m.connect(o),o.connect(d),d.connect(t),c.start(),n.push(c,m,o,d);const h=this._loopNoise("brown",.72),v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=95;const u=e.createGain();u.gain.value=.24,h.connect(v),v.connect(u),u.connect(t),h.start(),n.push(h,v,u);const i=()=>{if(!a||!this.ctx)return;const l=e.currentTime,y=e.createBufferSource();y.buffer=this.noiseBuffers.white;const g=e.createBiquadFilter();g.type="bandpass",g.frequency.value=2800+Math.random()*2400,g.Q.value=2;const f=e.createGain(),b=.045+Math.random()*.075;f.gain.setValueAtTime(1e-4,l),f.gain.linearRampToValueAtTime(b,l+.001),f.gain.exponentialRampToValueAtTime(1e-4,l+.006),y.connect(g),g.connect(f),f.connect(t),y.start(l,Math.random()*4,.01),r=window.setTimeout(i,140+Math.random()*680)};return i(),()=>{a=!1,r&&window.clearTimeout(r),this._disposeNodes(n)}}_disposeNodes(t){for(const e of t){try{"stop"in e&&typeof e.stop=="function"&&e.stop()}catch{}try{e.disconnect()}catch{}}}}const Z={all:{label:"全部声景",color:"var(--accent)"},nature:{label:"自然天气",color:"#0F766E"},city:{label:"城市烟火",color:"#EA580C"},indoor:{label:"室内静谧",color:"#2563EB"},custom:{label:"我的收录",color:"#7C3AED"}},Y={"balcony-rain":'<path d="M4.5 9.5a3.5 3.5 0 0 1 6.7-1.2A2.8 2.8 0 1 1 13 13.5H5.5a2.5 2.5 0 0 1-1-4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.5 15.2l-1 1.8M10 15.2l-1 1.8M13.2 15.2l-1 1.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"breakfast-steam":'<path d="M4 9.5h8.5v3.2a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 12.7V9.5Z" stroke="currentColor" stroke-width="1.45"/><path d="M12.5 10.5h1.5a1.5 1.5 0 0 1 0 3h-1.5" stroke="currentColor" stroke-width="1.45"/><path d="M6.8 6.8c0-1 .8-1.4.8-2.4M10 6.8c0-1 .8-1.4.8-2.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',"late-subway":'<rect x="4.5" y="3.5" width="9" height="10" rx="2" stroke="currentColor" stroke-width="1.45"/><path d="M4.5 8.5h9M7 11.2h.1M11 11.2h.1M6.5 13.5L5 16M11.5 13.5L13 16" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"afternoon-fan":'<circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="M9 3.6c1.5 1.2 1.8 3 0 5.4M14.2 9c-1.2 1.5-3 1.8-5.2 0M9 14.4c-1.5-1.2-1.8-3 0-5.4M3.8 9c1.2-1.5 3-1.8 5.2 0" stroke="currentColor" stroke-width="1.2"/>',"winter-hearth":'<path d="M9.4 3.2c.5 2.4-2.2 3.6-2.2 6.2 0 1.4 1 2.4 2.2 2.4s2.2-1 2.2-2.4c0-.8-.3-1.5-.8-2.1 1.8 1 2.8 2.6 2.8 4.4A4.6 4.6 0 0 1 9 16.3a4.6 4.6 0 0 1-4.6-4.6c0-3.2 2.6-5.2 5-8.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',"library-clock":'<circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.45"/><path d="M9 5.8V9l2.4 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',"dusk-river":'<path d="M2.8 7.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3M2.8 11.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"midnight-konbini":'<path d="M3.5 7.2h11v7.3h-11V7.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M3 7.2l1.2-3h9.6l1.2 3M7.2 14.5v-4.2h3.6v4.2" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',"forest-breeze":'<path d="M9 3L4.5 10.5h9L9 3Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5L5.2 13.5h7.6L9 7.5ZM9 13.5V16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',"vinyl-study":'<circle cx="9" cy="9" r="6.2" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="9" r="2.2" stroke="currentColor" stroke-width="1.3"/><circle cx="9" cy="9" r="0.6" fill="currentColor"/>',custom:'<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.45"/><circle cx="9" cy="9" r="1.8" fill="currentColor"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>'},ge=[{id:"balcony-rain",name:"阳台雨打铁皮",shortName:"阳台雨声",category:"nature",location:"梧桐老巷 · 四楼东晒台",timeOfDay:"21:40",weather:"微雨傍晚",story:"雨点落上防盗网顶的镀锌铁皮，密密匝匝又带着金属的温柔回响，让人只想倒一杯热茶留在屋檐下。",mapX:152,mapY:162,defaultVolume:.66,defaultPan:-.25,isCustom:!1},{id:"breakfast-steam",name:"早餐店蒸汽与杯盏",shortName:"早餐蒸汽",category:"city",location:"早市路口 · 阿婆豆浆铺",timeOfDay:"06:35",weather:"清晨薄雾",story:"竹笼屉掀起一团温热白雾，热豆浆冲进青花瓷碗，汤匙轻碰碗沿，是一整座旧城刚刚醒来的声音。",mapX:192,mapY:294,defaultVolume:.58,defaultPan:-.15,isCustom:!1},{id:"late-subway",name:"深夜末班地铁过弯",shortName:"末班地铁",category:"city",location:"一号线 · 高架弯道",timeOfDay:"23:48",weather:"深夜微风",story:"空荡的车厢轻轻摇晃，铁轨接缝传来稳稳的“咔哒、咔哒”，窗外掠过稀疏的路灯，心里反而踏实下来。",mapX:468,mapY:74,defaultVolume:.6,defaultPan:0,isCustom:!1},{id:"afternoon-fan",name:"午后老式风扇与蝉鸣",shortName:"老风扇蝉鸣",category:"indoor",location:"槐荫小园 · 老树屋檐",timeOfDay:"14:20",weather:"晴朗午后",story:"墨绿色摇头电扇慢悠悠地送来一阵又一阵风，窗外高枝上的蝉鸣隔着纱窗变得很轻，时光像被拉长了半拍。",mapX:446,mapY:256,defaultVolume:.56,defaultPan:.1,isCustom:!1},{id:"winter-hearth",name:"冬夜炉火噼啪",shortName:"冬夜炉火",category:"indoor",location:"青砖旧院 · 西厢暖炉",timeOfDay:"22:15",weather:"寒夜室内",story:"干透的松木在炉膛里偶尔爆出清脆的一星噼啪，火光贴着青砖墙晃动，把窗外的冷风隔在门外。",mapX:814,mapY:184,defaultVolume:.55,defaultPan:.3,isCustom:!1},{id:"library-clock",name:"图书馆翻书与旧钟",shortName:"旧馆钟摆",category:"indoor",location:"南岸旧书馆 · 二楼阅览室",timeOfDay:"16:05",weather:"静谧室内",story:"斜阳落在长木桌上，墙角老座钟以每秒一次的沉稳木质滴答守着安静，偶尔有人轻轻翻过一页纸。",mapX:654,mapY:188,defaultVolume:.52,defaultPan:.2,isCustom:!1},{id:"dusk-river",name:"黄昏江边微浪",shortName:"黄昏江浪",category:"nature",location:"清溪江岸 · 石阶渡口",timeOfDay:"18:30",weather:"市井黄昏",story:"晚霞沉入江面，微浪一排排漫过潮湿的石阶又退去，风里带着淡淡的水汽与远岸归船的余波。",mapX:266,mapY:448,defaultVolume:.58,defaultPan:-.2,isCustom:!1},{id:"midnight-konbini",name:"凌晨便利店微鸣",shortName:"凌晨便利店",category:"city",location:"十字街角 · 24H 便利店",timeOfDay:"02:15",weather:"凌晨微凉",story:"冰柜压缩机发出低沉温暖的嗡鸣，关东煮冒着细微热气，自动门偶尔轻响一声柔和风铃，迎进一位夜归人。",mapX:744,mapY:360,defaultVolume:.54,defaultPan:.25,isCustom:!1},{id:"forest-breeze",name:"槐荫林间晨风鸟鸣",shortName:"林间晨风",category:"nature",location:"槐荫小园 · 东侧林荫道",timeOfDay:"07:15",weather:"清晨微风",story:"晨风穿过浓密槐树冠沙沙作响，高枝上偶尔传来两声清亮柔和的画眉远鸣，像把整片森林搬进书桌旁。",mapX:522,mapY:312,defaultVolume:.54,defaultPan:-.1,isCustom:!1},{id:"vinyl-study",name:"旧书店黑胶底噪与雨窗",shortName:"黑胶底噪",category:"indoor",location:"旧书馆地下 · 唱片试听角",timeOfDay:"20:10",weather:"微雨室内",story:"唱针轻落黑胶沟槽，柔和的模拟炒豆声与温暖低频底噪交织，让人一秒沉入深度阅读与写作的心流。",mapX:604,mapY:410,defaultVolume:.5,defaultPan:0,isCustom:!1}],N=[{id:"rainy-writing",name:"雨夜写稿",tag:"深度专注",desc:"阳台雨声 · 旧馆钟摆 · 微弱炉火",mix:{"balcony-rain":.68,"library-clock":.44,"winter-hearth":.28},pans:{"balcony-rain":-.35,"library-clock":.3,"winter-hearth":.15}},{id:"vinyl-deep-work",name:"黑胶自习室",tag:"心流阅读",desc:"黑胶底噪 · 旧馆钟摆 · 屋檐细雨",mix:{"vinyl-study":.62,"library-clock":.42,"balcony-rain":.32},pans:{"vinyl-study":0,"library-clock":.35,"balcony-rain":-.4}},{id:"sunday-morning",name:"周日赖床",tag:"松弛慢醒",desc:"早市蒸汽 · 林间晨风 · 屋檐细雨",mix:{"breakfast-steam":.56,"forest-breeze":.42,"balcony-rain":.24}},{id:"midnight-commute",name:"深夜赶路",tag:"独处疗愈",desc:"末班地铁 · 24H便利店 · 夜江微浪",mix:{"late-subway":.62,"midnight-konbini":.48,"dusk-river":.22}},{id:"forest-breath",name:"森林深呼吸",tag:"自然放空",desc:"林间晨风 · 黄昏江浪 · 远蝉微风",mix:{"forest-breeze":.68,"dusk-river":.48,"afternoon-fan":.22}},{id:"afternoon-drift",name:"午后发呆",tag:"助眠小憩",desc:"老风扇蝉鸣 · 黄昏江浪 · 翻书旧钟",mix:{"afternoon-fan":.56,"dusk-river":.52,"library-clock":.3}}];function J(s,t){const e=31.236+(560-t)/560*.018,n=121.472+s/960*.026,a=r=>{const c=Math.floor(r),m=(r-c)*60,o=Math.floor(m),d=Math.floor((m-o)*60);return`${c}°${String(o).padStart(2,"0")}′${String(d).padStart(2,"0")}″`};return`${a(e)}N · ${a(n)}E`}function S(s,t="info"){const e=document.getElementById("toast-container");if(!e)return;const n=document.createElement("div");n.className=`toast toast-${t}`,n.textContent=s,e.appendChild(n),window.setTimeout(()=>{n.classList.add("is-leaving"),window.setTimeout(()=>n.remove(),220)},2600)}const be="LivingSoundscapeAudioDB",we=1,_="audio_blobs";function K(){return new Promise((s,t)=>{if(!("indexedDB"in window)){t(new Error("当前浏览器不支持 IndexedDB"));return}const e=indexedDB.open(be,we);e.onupgradeneeded=()=>{const n=e.result;n.objectStoreNames.contains(_)||n.createObjectStore(_,{keyPath:"id"})},e.onsuccess=()=>s(e.result),e.onerror=()=>t(e.error)})}async function xe(s,t){const e=await K();await new Promise((n,a)=>{const r=e.transaction(_,"readwrite");r.objectStore(_).put({id:s,blob:t,savedAt:Date.now()}),r.oncomplete=()=>n(),r.onerror=()=>a(r.error)})}async function ke(s){try{const t=await K();return await new Promise((e,n)=>{const r=t.transaction(_,"readonly").objectStore(_).get(s);r.onsuccess=()=>{const c=r.result;e(c?.blob??null)},r.onerror=()=>n(r.error)})}catch{return null}}async function Te(s){try{const t=await K();await new Promise((e,n)=>{const a=t.transaction(_,"readwrite");a.objectStore(_).delete(s),a.oncomplete=()=>e(),a.onerror=()=>n(a.error)})}catch{}}const ie="living_soundscape_v2",Me="living_soundscape_recipes_v1";class Se{engine=new ye;theme="light";masterVolume=.8;warmth=0;isMuted=!1;vizMode="wave";customTracks=[];savedRecipes=[];trackStates=new Map;soloTrackId=null;activePresetId=null;selectedMapTrackId=null;timer={mode:"focus",totalSeconds:0,remainingSeconds:0,running:!1,fading:!1};timerInterval=null;listeners=new Set;constructor(){this._hydratePersisted(),this._initTrackStates()}subscribe(t){return this.listeners.add(t),()=>this.listeners.delete(t)}emit(){this.listeners.forEach(t=>t())}getAllTracks(){return[...ge,...this.customTracks]}getTrackById(t){return this.getAllTracks().find(e=>e.id===t)}getTrackState(t){const e=this.trackStates.get(t);if(e)return e;const n=this.getTrackById(t),a={active:!1,volume:n?.defaultVolume??.6,pan:n?.defaultPan??0};return this.trackStates.set(t,a),a}getActiveTracks(){return this.getAllTracks().filter(t=>this.getTrackState(t.id).active)}async initAsync(){this.applyTheme(this.theme,!1),this.engine.setMasterVolume(this.masterVolume),this.engine.setWarmth(this.warmth);for(const t of this.customTracks){const e=await ke(t.id);e&&this.engine.registerCustomAudio(t.id,e)}this.emit()}applyTheme(t,e=!0){this.theme=t,document.documentElement.dataset.theme=t,this._persist(),e&&S(t==="dark"?"已切换至夜幕声场室暗色模式":"已切换至晨雾声学馆亮色模式"),this.emit()}setVizMode(t){this.vizMode=t,this.emit()}async toggleTrack(t){const e=this.getTrackState(t),n=!e.active;n&&this.soloTrackId&&this.soloTrackId!==t&&(this.soloTrackId=null),await this.setTrackVolume(t,n?Math.max(.25,e.volume):e.volume,n)}async setTrackVolume(t,e,n){const a=this.getTrackState(t),r=Math.max(0,Math.min(1,e)),c=n!==void 0?n:r>.01;a.volume=r>.01?r:a.volume,a.active=c,this.activePresetId=null;try{await this.engine.setTrackState(t,c,a.volume,a.pan)}catch(m){a.active=!1,S(m instanceof Error?m.message:"音频启动失败，请重试","error")}this.emit()}setTrackPan(t,e){const n=this.getTrackState(t);n.pan=Math.max(-1,Math.min(1,e)),this.engine.setTrackPan(t,n.pan),this.emit()}async toggleSolo(t){if(this.soloTrackId===t){this.soloTrackId=null;for(const e of this.getAllTracks()){const n=this.getTrackState(e.id);await this.engine.setTrackState(e.id,n.active,n.volume,n.pan)}S("已退出独奏模式")}else{this.soloTrackId=t;const e=this.getTrackState(t);e.active=!0;for(const a of this.getAllTracks()){const r=this.getTrackState(a.id),c=a.id===t;await this.engine.setTrackState(a.id,c,r.volume,r.pan)}const n=this.getTrackById(t);S(`正在独奏试听：${n?.name??t}`)}this.emit()}setMasterVolume(t){this.masterVolume=Math.max(0,Math.min(1,t)),this.engine.setMasterVolume(this.masterVolume),this._persist(),this.emit()}setWarmth(t){this.warmth=Math.max(0,Math.min(1,t)),this.engine.setWarmth(this.warmth),this._persist(),this.emit()}async toggleMuteOrStartDefault(){if(this.getActiveTracks().length===0){await this.applyRecipe(N[0]),S(`已一键启动默认声景「${N[0].name}」`,"success");return}this.isMuted=!this.isMuted,this.engine.setMuted(this.isMuted),S(this.isMuted?"主输出已静音":"已恢复声景输出"),this.emit()}clearAllTracks(){this.soloTrackId=null,this.activePresetId=null,this.engine.stopAll(),this.trackStates.forEach(t=>{t.active=!1}),this.emit()}async applyRecipe(t){this.soloTrackId=null,this.isMuted=!1,this.engine.setMuted(!1);const e=new Set(Object.keys(t.mix));for(const n of this.getAllTracks()){const a=this.getTrackState(n.id);e.has(n.id)?(a.active=!0,a.volume=t.mix[n.id],t.pans&&typeof t.pans[n.id]=="number"&&(a.pan=t.pans[n.id]),await this.engine.setTrackState(n.id,!0,a.volume,a.pan)):a.active&&(a.active=!1,this.engine.stopTrack(n.id))}this.activePresetId=t.id,this.emit()}saveCurrentMixAsRecipe(t,e="个人配方"){const n=this.getActiveTracks();if(n.length===0)return S("请先开启至少 1 条声轨再保存配方","error"),null;const a={},r={};n.forEach(m=>{const o=this.getTrackState(m.id);a[m.id]=Math.round(o.volume*100)/100,r[m.id]=Math.round(o.pan*100)/100});const c={id:`user-recipe-${Date.now()}`,name:t.trim(),tag:e.trim()||"个人配方",desc:n.map(m=>m.shortName).slice(0,4).join(" · "),isCustom:!0,mix:a,pans:r};return this.savedRecipes.unshift(c),this.activePresetId=c.id,this._persist(),this.emit(),S(`已保存专属配方「${c.name}」`,"success"),c}deleteSavedRecipe(t){this.savedRecipes=this.savedRecipes.filter(e=>e.id!==t),this.activePresetId===t&&(this.activePresetId=null),this._persist(),this.emit(),S("已删除该专属配方")}async addCustomTrack(t,e){const n=`custom-${Date.now()}`,a={...t,id:n,category:"custom",defaultVolume:.72,defaultPan:0,isCustom:!0,createdAt:new Date().toISOString(),mimeType:e.type||"audio/webm"};await xe(n,e),this.engine.registerCustomAudio(n,e),this.customTracks.unshift(a),this.trackStates.set(n,{active:!0,volume:.72,pan:0}),this._persist();try{await this.engine.setTrackState(n,!0,.72,0)}catch{S("录音已保存至地图，点击地标即可尝试播放")}return this.selectedMapTrackId=n,this.emit(),a}async removeCustomTrack(t){this.engine.removeCustomTrack(t),this.customTracks=this.customTracks.filter(e=>e.id!==t),this.trackStates.delete(t),this.selectedMapTrackId===t&&(this.selectedMapTrackId=null),await Te(t),this._persist(),this.emit(),S("已移除该自定义声景地标")}encodeCurrentMixParam(){return this.getActiveTracks().map(e=>`${e.id}:${Math.round(this.getTrackState(e.id).volume*100)}`).join(",")}async applyMixFromParam(t){const e=t.split(",").map(a=>a.split(":")).filter(([a,r])=>a&&!Number.isNaN(Number(r)));if(e.length===0)return!1;const n={};for(const[a,r]of e)this.getTrackById(a)&&(n[a]=Math.max(.05,Math.min(1,Number(r)/100)));return Object.keys(n).length===0?!1:(await this.applyRecipe({id:"shared-mix",name:"好友分享的声景配方",tag:"分享导入",desc:"",mix:n}),!0)}startTimer(t,e="focus"){this.cancelTimer(!1);const n=Math.max(60,Math.round(t*60));this.timer={mode:e,totalSeconds:n,remainingSeconds:n,running:!0,fading:!1},this.getActiveTracks().length===0&&this.applyRecipe(N[0]),this.timerInterval=window.setInterval(()=>{this.timer.running&&(this.timer.remainingSeconds=Math.max(0,this.timer.remainingSeconds-1),this.timer.remainingSeconds===7&&!this.timer.fading&&(this.timer.fading=!0,this.engine.fadeOutAndStop(6.5,()=>{this.trackStates.forEach(a=>{a.active=!1}),this.activePresetId=null,this.timer.running=!1,this.timer.fading=!1,this.timer.remainingSeconds=0,this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),S(e==="sleep"?"助眠声景已温柔淡出，晚安 🌙":"专注计时完成，声景已柔和收尾 ✨","success"),this.emit()})),this.timer.remainingSeconds===0&&!this.timer.fading&&this.cancelTimer(!1),this.emit())},1e3),S(`已开启 ${t} 分钟${e==="sleep"?"助眠渐隐":"番茄专注"}定时`,"success"),this.emit()}cancelTimer(t=!0){this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.timer={...this.timer,running:!1,fading:!1,remainingSeconds:0,totalSeconds:0},t&&S("已停止定时"),this.emit()}exportBackupJson(){return JSON.stringify({app:"living-soundscape-map",version:2,exportedAt:new Date().toISOString(),data:{theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,savedRecipes:this.savedRecipes}},null,2)}importBackupJson(t){const e=JSON.parse(t),n=e.data??e;if(!n||typeof n!="object")throw new Error("备份格式不正确");Array.isArray(n.savedRecipes)&&(this.savedRecipes=n.savedRecipes),(n.theme==="light"||n.theme==="dark")&&this.applyTheme(n.theme,!1),typeof n.masterVolume=="number"&&this.setMasterVolume(n.masterVolume),typeof n.warmth=="number"&&this.setWarmth(n.warmth),this._persist(),this.emit()}_initTrackStates(){for(const t of this.getAllTracks())this.trackStates.has(t.id)||this.trackStates.set(t.id,{active:!1,volume:t.defaultVolume,pan:t.defaultPan})}_hydratePersisted(){try{const t=localStorage.getItem(ie);if(t){const n=JSON.parse(t);this.theme=n.theme==="dark"?"dark":"light",this.masterVolume=typeof n.masterVolume=="number"?n.masterVolume:.8,this.warmth=typeof n.warmth=="number"?n.warmth:0,this.savedRecipes=Array.isArray(n.savedRecipes)?n.savedRecipes:[],this.customTracks=Array.isArray(n.customTracks)?n.customTracks:[];return}const e=localStorage.getItem(Me);if(e){const n=JSON.parse(e);Array.isArray(n)&&(this.savedRecipes=n.map(a=>({...a,tag:a.tag||"个人配方",isCustom:!0})))}}catch{}}_persist(){const t={theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,savedRecipes:this.savedRecipes,customTracks:this.customTracks};try{localStorage.setItem(ie,JSON.stringify(t))}catch{}}}const p=new Se;function qe(s){const t=Math.floor(s/60),e=s%60;return`${String(t).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function Ae(s){s.innerHTML=`
    <div class="dock-inner">
      <div class="dock-left">
        <button id="dock-play-btn" class="dock-play-btn" type="button" title="播放 / 静音 (快捷键 Space)" aria-label="播放或静音">
          <span id="dock-play-icon">▶</span>
        </button>
        <div class="dock-status-meta">
          <div class="dock-status-row">
            <span id="dock-led" class="status-led"></span>
            <strong id="dock-title" class="dock-title">声场待机中</strong>
          </div>
          <div id="dock-active-pills" class="dock-pills">点选地图地标或按 Space 一键启声</div>
        </div>
      </div>

      <div class="dock-right">
        <button id="dock-timer-pill" class="dock-timer-pill" type="button" hidden title="前往专注与助眠计时">
          ⏱ <span id="dock-timer-text">00:00</span>
        </button>
        <div class="dock-vol-wrap">
          <label for="dock-vol-slider" class="sr-only">主输出音量</label>
          <span class="dock-vol-icon" aria-hidden="true">🔊</span>
          <input id="dock-vol-slider" class="studio-slider" type="range" min="0" max="100" value="80" />
          <span id="dock-vol-readout" class="mono-num">80%</span>
        </div>
        <button id="dock-mixer-btn" class="btn btn-soft btn-sm" type="button">🎚️ 精调</button>
        <button id="dock-clear-btn" class="btn btn-ghost btn-sm" type="button" title="清空所有声轨">清空</button>
      </div>
    </div>
  `;const t=s.querySelector("#dock-play-btn"),e=s.querySelector("#dock-play-icon"),n=s.querySelector("#dock-led"),a=s.querySelector("#dock-title"),r=s.querySelector("#dock-active-pills"),c=s.querySelector("#dock-vol-slider"),m=s.querySelector("#dock-vol-readout"),o=s.querySelector("#dock-timer-pill"),d=s.querySelector("#dock-timer-text"),h=s.querySelector("#dock-mixer-btn"),v=s.querySelector("#dock-clear-btn");t.addEventListener("click",()=>{p.toggleMuteOrStartDefault()}),c.addEventListener("input",()=>{p.setMasterVolume(Number(c.value)/100)}),o.addEventListener("click",()=>$("focus")),h.addEventListener("click",()=>$("mixer")),v.addEventListener("click",()=>p.clearAllTracks());const u=()=>{const i=p.getActiveTracks(),l=i.length>0&&!p.isMuted;n.classList.toggle("is-live",l),t.classList.toggle("is-live",l),e.textContent=l?"❚❚":"▶",i.length===0?(a.textContent="声场待机中",r.textContent="点选地图地标、场景配方或按 Space 一键启声"):p.isMuted?(a.textContent=`已静音 · ${i.length} 轨待命`,r.textContent=i.map(g=>g.shortName).join(" · ")):(a.textContent=`正在混音 · ${i.length} 轨运行`,r.textContent=i.map(g=>g.shortName).join(" · "));const y=Math.round(p.masterVolume*100);c.value=String(y),m.textContent=`${y}%`,v.disabled=i.length===0,p.timer.running?(o.hidden=!1,d.textContent=p.timer.fading?"淡出中…":qe(p.timer.remainingSeconds)):o.hidden=!0};return u(),p.subscribe(u)}function R(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function re(s){if(Math.abs(s)<.08)return"居中 C";const t=Math.round(Math.abs(s)*100);return s<0?`偏左 L${t}`:`偏右 R${t}`}function Ce(s){let t="all";s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">南岸旧城 · 角落声景地图</h2>
        <p class="page-desc">点击任意地标即可启停对应声景并查看城市记忆；点击地图空白处可标注并收录你的专属角落声音。</p>
      </div>
      <div class="page-head-actions">
        <div id="map-cat-pills" class="pill-group" role="group" aria-label="按声景类别筛选"></div>
        <button id="map-go-collect" class="btn btn-primary btn-sm" type="button">🎙️ 收录新声景</button>
      </div>
    </div>

    <div class="map-page-grid">
      <!-- 左侧：互动矢量社区地图 -->
      <div class="surface-card map-card">
        <div class="map-card-bar">
          <span class="mono-tag">ARCHIVE MAP · 10 内置地标</span>
          <span id="map-coords-readout" class="mono-num">31°14′12″N · 121°28′40″E</span>
        </div>

        <div class="map-svg-stage">
          <svg id="city-map-svg" class="city-map-svg" viewBox="0 0 960 560" role="img" aria-label="南岸旧城生活声景矢量地图">
            <defs>
              <pattern id="pat-park" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <line x1="0" y1="0" x2="0" y2="10" stroke="var(--map-park-stroke)" stroke-width="1" opacity="0.28" />
              </pattern>
              <pattern id="pat-water" width="18" height="12" patternUnits="userSpaceOnUse">
                <path d="M0 6 Q4.5 3.5 9 6 T18 6" fill="none" stroke="var(--map-water-stroke)" stroke-width="0.9" opacity="0.35" />
              </pattern>
            </defs>

            <!-- 基底画布 -->
            <rect x="0" y="0" width="960" height="560" fill="var(--map-terrain)" />

            <!-- 外框标尺刻度 -->
            <g stroke="var(--map-grid)" stroke-width="1" fill="none">
              <rect x="14" y="14" width="932" height="532" rx="8" />
              <line x1="240" y1="14" x2="240" y2="24" />
              <line x1="480" y1="14" x2="480" y2="24" />
              <line x1="720" y1="14" x2="720" y2="24" />
              <line x1="240" y1="536" x2="240" y2="546" />
              <line x1="480" y1="536" x2="480" y2="546" />
              <line x1="720" y1="536" x2="720" y2="546" />
            </g>

            <!-- 清溪江水域 -->
            <g>
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="var(--map-water)" />
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="url(#pat-water)" />
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488" fill="none" stroke="var(--map-water-stroke)" stroke-width="2.2" />
            </g>

            <!-- 槐荫小园绿地 -->
            <g>
              <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="var(--map-park)" stroke="var(--map-park-stroke)" stroke-width="1.3" stroke-opacity="0.4" />
              <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="url(#pat-park)" />
              <path d="M 55 344 C 120 342, 195 368, 232 396 C 172 392, 102 376, 48 372 Z" fill="var(--map-park)" opacity="0.85" />
            </g>

            <!-- 街区建筑轮廓 -->
            <g fill="var(--map-block)" stroke="var(--map-block-stroke)" stroke-width="1">
              <rect x="86" y="138" width="76" height="44" rx="4" />
              <rect x="172" y="138" width="54" height="34" rx="4" />
              <rect x="108" y="192" width="84" height="36" rx="4" />
              <rect x="100" y="264" width="66" height="38" rx="4" />
              <rect x="176" y="266" width="56" height="36" rx="4" />
              <rect x="242" y="264" width="48" height="48" rx="4" />
              <rect x="614" y="160" width="82" height="54" rx="4" />
              <rect x="758" y="144" width="76" height="34" rx="4" />
              <rect x="758" y="188" width="48" height="52" rx="4" />
              <rect x="814" y="188" width="56" height="44" rx="4" />
              <rect x="624" y="330" width="66" height="44" rx="4" />
              <rect x="704" y="328" width="76" height="50" rx="4" />
              <rect x="794" y="334" width="66" height="42" rx="4" />
              <rect x="572" y="388" width="76" height="40" rx="4" />
              <rect x="334" y="128" width="68" height="34" rx="4" />
              <rect x="414" y="128" width="62" height="34" rx="4" />
            </g>

            <!-- 道路与一号线高架弯道 -->
            <g fill="none">
              <path d="M 24 246 L 936 246" stroke="var(--map-road)" stroke-width="12" stroke-linecap="round" />
              <path d="M 304 24 L 304 426" stroke="var(--map-road)" stroke-width="11" stroke-linecap="round" />
              <path d="M 594 24 L 594 468" stroke="var(--map-road)" stroke-width="11" stroke-linecap="round" />
              <path d="M 24 324 L 936 324" stroke="var(--map-road)" stroke-width="7" stroke-linecap="round" opacity="0.85" />
              <!-- 地铁高架线 -->
              <path d="M 20 112 Q 250 76 470 74 T 940 106" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="9 6" opacity="0.72" />
            </g>

            <!-- 区域地名水墨标注 -->
            <g fill="var(--map-label)" font-size="12" font-weight="600" letter-spacing="1.5">
              <text x="90" y="128">梧桐老巷</text>
              <text x="104" y="258">早市路口</text>
              <text x="412" y="232">槐荫小园</text>
              <text x="616" y="150">南岸旧书馆</text>
              <text x="760" y="134">青砖旧院</text>
              <text x="708" y="320">十字街角</text>
              <text x="150" y="514" fill="var(--map-water-stroke)">清溪江 · QINGXI RIVER</text>
              <text x="394" y="58" fill="var(--accent)" font-size="11">一号线高架弯道</text>
            </g>

            <!-- 动态地标图层 -->
            <g id="map-pins-layer"></g>
          </svg>
        </div>
      </div>

      <!-- 右侧：地标声景故事与空间调节面板 -->
      <aside id="map-inspector" class="surface-card inspector-card" aria-label="声景故事详情"></aside>
    </div>
  `;const e=s.querySelector("#city-map-svg"),n=s.querySelector("#map-pins-layer"),a=s.querySelector("#map-coords-readout"),r=s.querySelector("#map-cat-pills"),c=s.querySelector("#map-inspector");s.querySelector("#map-go-collect").addEventListener("click",()=>{$("collect")});const m=()=>{const u=p.getAllTracks();return t==="all"?u:u.filter(i=>i.category===t)},o=()=>{const u=["all","nature","city","indoor","custom"];r.innerHTML=u.map(i=>{const l=i==="all"?p.getAllTracks().length:p.getAllTracks().filter(y=>y.category===i).length;return`
          <button
            class="filter-pill ${t===i?"is-active":""}"
            data-map-cat="${i}"
            type="button"
          >${Z[i].label} (${l})</button>
        `}).join("")},d=()=>{const u=m();n.innerHTML=u.map(i=>{const l=p.getTrackState(i.id),y=p.selectedMapTrackId===i.id,g=Y[i.id]||Y.custom;return`
          <g
            class="map-pin-group ${l.active?"is-active":""} ${y?"is-selected":""} ${i.isCustom?"is-custom":""}"
            transform="translate(${i.mapX}, ${i.mapY})"
            data-pin-id="${R(i.id)}"
            role="button"
            tabindex="0"
            aria-label="${R(i.name)} · ${l.active?"播放中":"未开启"}"
          >
            ${l.active?'<circle class="pin-ripple" r="18" /><circle class="pin-ripple pin-ripple-2" r="18" />':""}
            <circle class="pin-body" r="17" />
            <g transform="translate(-9, -9)" class="pin-svg-icon">${g}</g>
            <g transform="translate(0, 29)">
              <rect class="pin-label-bg" x="-42" y="-10" width="84" height="20" rx="10" />
              <text class="pin-label-txt" text-anchor="middle" y="4">${R(i.shortName)}</text>
            </g>
          </g>
        `}).join("")},h=()=>{const u=m();let i=p.selectedMapTrackId?p.getTrackById(p.selectedMapTrackId):void 0;if(i||(i=p.getActiveTracks()[0]||u[0]),!i){c.innerHTML=`
        <div class="empty-block">
          <div class="empty-icon">🎙️</div>
          <h3>还没有自定义的角落收录</h3>
          <p>点击地图任意空白处，或前往收录台录制一段属于你的生活环境声。</p>
          <button id="empty-collect-btn" class="btn btn-primary btn-sm" type="button">前往收录新声景</button>
        </div>
      `,c.querySelector("#empty-collect-btn")?.addEventListener("click",()=>$("collect"));return}const l=p.getTrackState(i.id),y=Math.round(l.volume*100),g=Math.round(l.pan*100),f=Z[i.category];c.innerHTML=`
      <div class="inspector-top">
        <span class="badge-pill">${f.label}</span>
        <span class="mono-num">${R(i.timeOfDay)} · ${R(i.weather)}</span>
      </div>

      <h3 class="inspector-title">${R(i.name)}</h3>
      <div class="inspector-loc">📍 ${R(i.location)}</div>

      <blockquote class="inspector-story">“${R(i.story)}”</blockquote>

      <div class="inspector-controls">
        <div class="control-line">
          <label for="insp-vol">轨道音量</label>
          <input id="insp-vol" class="studio-slider" type="range" min="0" max="100" value="${y}" />
          <span id="insp-vol-num" class="mono-num">${y}%</span>
        </div>
        <div class="control-line">
          <label for="insp-pan">立体声像</label>
          <input id="insp-pan" class="studio-slider" type="range" min="-100" max="100" value="${g}" />
          <span id="insp-pan-num" class="mono-num">${re(l.pan)}</span>
        </div>
      </div>

      <div class="inspector-actions">
        <button id="insp-toggle-btn" class="btn ${l.active?"btn-accent-live":"btn-primary"}" type="button">
          ${l.active?"❚❚ 暂停此声景":"▶ 开启此声景"}
        </button>
        <button id="insp-mixer-btn" class="btn btn-soft" type="button">🎚️ 去混音台精调</button>
        ${i.isCustom?'<button id="insp-del-btn" class="btn btn-ghost btn-sm" type="button">🗑️ 移除地标</button>':""}
      </div>

      <div class="inspector-foot-hint">
        💡 提示：多个地标可以同时点亮叠加混音，或在地图空白处点击直接钉入你的新录音。
      </div>
    `;const b=i.id;c.querySelector("#insp-toggle-btn").addEventListener("click",()=>{p.toggleTrack(b)}),c.querySelector("#insp-mixer-btn").addEventListener("click",()=>{$("mixer")}),c.querySelector("#insp-vol").addEventListener("input",w=>{const x=Number(w.currentTarget.value);c.querySelector("#insp-vol-num").textContent=`${x}%`,p.setTrackVolume(b,x/100)}),c.querySelector("#insp-pan").addEventListener("input",w=>{const x=Number(w.currentTarget.value)/100;c.querySelector("#insp-pan-num").textContent=re(x),p.setTrackPan(b,x)}),c.querySelector("#insp-del-btn")?.addEventListener("click",()=>{p.removeCustomTrack(b)})};r.addEventListener("click",u=>{const i=u.target.closest("[data-map-cat]");i&&(t=i.dataset.mapCat,o(),d(),h())}),e.addEventListener("mousemove",u=>{const i=e.getBoundingClientRect(),l=Math.round((u.clientX-i.left)/i.width*960),y=Math.round((u.clientY-i.top)/i.height*560);a.textContent=J(l,y)}),e.addEventListener("click",u=>{const i=u.target.closest("[data-pin-id]");if(i){const f=i.dataset.pinId;p.selectedMapTrackId=f,p.toggleTrack(f);return}const l=e.getBoundingClientRect(),y=Math.max(40,Math.min(920,Math.round((u.clientX-l.left)/l.width*960))),g=Math.max(40,Math.min(520,Math.round((u.clientY-l.top)/l.height*560)));$("collect",{x:y,y:g})});const v=()=>{o(),d(),h()};return v(),p.subscribe(v)}function Be(s,t){let e=0,n=!0;const a=s.getContext("2d");if(!a)return()=>{};const r=()=>{if(!n)return;const c=Math.min(window.devicePixelRatio||1,2),m=s.getBoundingClientRect(),o=Math.max(240,Math.floor(m.width)),d=Math.max(88,Math.floor(m.height));(s.width!==Math.floor(o*c)||s.height!==Math.floor(d*c))&&(s.width=Math.floor(o*c),s.height=Math.floor(d*c)),a.setTransform(c,0,0,c,0,0);const v=p.theme==="dark"?"#0B1218":"#0F1A22",u="rgba(45, 212, 191, 0.12)",i="#2DD4BF",l="#FB923C";a.fillStyle=v,a.fillRect(0,0,o,d),a.strokeStyle=u,a.lineWidth=1,a.beginPath(),a.moveTo(0,d/2),a.lineTo(o,d/2);for(let w=o/6;w<o;w+=o/6)a.moveTo(w,0),a.lineTo(w,d);a.stroke();const{timeDomain:y,frequency:g,db:f}=p.engine.getVisualizerData(),b=p.getActiveTracks().length;if(t){const w=b===0||!Number.isFinite(f)?"-∞ dB":`${f.toFixed(1)} dB`;t(w)}if(b===0||p.isMuted||!y||!g)a.strokeStyle="rgba(45, 212, 191, 0.35)",a.lineWidth=1.6,a.beginPath(),a.moveTo(0,d/2),a.lineTo(o,d/2),a.stroke();else if(p.vizMode==="wave"){a.strokeStyle=i,a.lineWidth=2,a.beginPath();const w=Math.max(1,Math.floor(y.length/o));let x=0;for(let k=0;k<y.length;k+=w){const T=(y[k]-128)/128,q=d/2+T*(d*.42);x===0?a.moveTo(x,q):a.lineTo(x,q),x+=o/(y.length/w)}a.stroke()}else{const x=(o-24)/44,k=Math.floor(g.length*.48);for(let T=0;T<44;T++){const q=Math.floor(T/44*k),A=g[q]/255,C=Math.max(3,A*(d-22)),E=12+T*x,O=d-10-C;a.fillStyle=A>.72?l:i,a.fillRect(E+1,O,Math.max(2,x-3),C)}}e=window.requestAnimationFrame(r)};return e=window.requestAnimationFrame(r),()=>{n=!1,window.cancelAnimationFrame(e)}}function Le(s){let t=0,e=!0,n=0;const a=s.getContext("2d");if(!a)return()=>{};const r=()=>{if(!e)return;const c=Math.min(window.devicePixelRatio||1,2),m=260;s.width!==m*c&&(s.width=m*c,s.height=m*c),a.setTransform(c,0,0,c,0,0),a.clearRect(0,0,m,m);const{rms:o}=p.engine.getVisualizerData(),d=p.getActiveTracks().length>0&&!p.isMuted;n+=d?.018:.008;const h=m/2,v=m/2,u=d?Math.min(1,o*5.2):0,i=Math.sin(n)*7;for(let l=2;l>=0;l--){const y=58+l*24+i*(l*.45+.5)+u*18;a.beginPath(),a.arc(h,v,y,0,Math.PI*2),a.fillStyle=l===0?"rgba(20, 184, 166, 0.24)":l===1?"rgba(20, 184, 166, 0.12)":"rgba(20, 184, 166, 0.06)",a.fill()}if(p.timer.running&&p.timer.totalSeconds>0){const l=p.timer.remainingSeconds/p.timer.totalSeconds;a.beginPath(),a.arc(h,v,108,-Math.PI/2,-Math.PI/2+Math.PI*2*l),a.strokeStyle=p.timer.fading?"#FB923C":"#14B8A6",a.lineWidth=4.5,a.lineCap="round",a.stroke()}t=window.requestAnimationFrame(r)};return t=window.requestAnimationFrame(r),()=>{e=!1,window.cancelAnimationFrame(t)}}function P(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function $e(s){if(Math.abs(s)<.08)return"C";const t=Math.round(Math.abs(s)*100);return s<0?`L${t}`:`R${t}`}function Ee(s,t){const e=t.get("mix");e&&p.applyMixFromParam(e).then(f=>{f&&S("已加载分享的专属声景混音配方 ✨","success")}),s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">多轨声学混音台</h2>
        <p class="page-desc">实时调节 10 组程序化声景与自定义录音的音量、立体声像（L/R）与空间暖度滤镜，打造专属背景音场。</p>
      </div>
      <div class="page-head-actions">
        <button id="mixer-share-btn" class="btn btn-soft btn-sm" type="button">🔗 复制混音链接</button>
        <button id="mixer-save-open" class="btn btn-primary btn-sm" type="button">＋ 保存为配方</button>
      </div>
    </div>

    <!-- 保存配方抽屉 -->
    <form id="mixer-save-form" class="surface-card inline-save-bar" hidden>
      <input id="mixer-recipe-name" class="studio-input" type="text" placeholder="给这套混音起个名字，如：雨夜写代码..." maxlength="24" required />
      <input id="mixer-recipe-tag" class="studio-input" style="max-width:160px;" type="text" placeholder="标签（如：专注）" maxlength="10" />
      <button class="btn btn-primary btn-sm" type="submit">确认保存</button>
      <button id="mixer-save-cancel" class="btn btn-ghost btn-sm" type="button">取消</button>
    </form>

    <!-- 实时示波器与主控总线 -->
    <section class="surface-card monitor-deck" aria-label="实时声场监控与主控总线">
      <div class="monitor-top">
        <div class="monitor-meta">
          <span class="mono-tag">LIVE ANALYSER · 60FPS</span>
          <span id="mixer-db-readout" class="mono-num db-pill">-∞ dB</span>
          <span id="mixer-active-count" class="mono-num">0 轨运行</span>
        </div>
        <div class="segmented-switch" role="group" aria-label="示波模式">
          <button id="viz-wave-btn" class="seg-btn is-active" type="button">波形 Wave</button>
          <button id="viz-spec-btn" class="seg-btn" type="button">频谱 Spec</button>
        </div>
      </div>

      <div class="scope-frame">
        <canvas id="mixer-scope-canvas" class="scope-canvas"></canvas>
      </div>

      <div class="master-bus-grid">
        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-master-vol">主输出电平 Master</label>
            <span id="mixer-master-val" class="mono-num">80%</span>
          </div>
          <input id="mixer-master-vol" class="studio-slider" type="range" min="0" max="100" value="80" />
        </div>

        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-warmth">空间暖度滤镜 Warmth EQ</label>
            <span id="mixer-warmth-val" class="mono-num">通透</span>
          </div>
          <input id="mixer-warmth" class="studio-slider" type="range" min="0" max="100" value="0" />
        </div>

        <div class="bus-actions">
          <button id="mixer-mute-btn" class="btn btn-outline btn-sm" type="button">🔇 静音 / 恢复</button>
          <button id="mixer-clear-btn" class="btn btn-ghost btn-sm" type="button">清空全轨</button>
          <button id="mixer-focus-btn" class="btn btn-soft btn-sm" type="button">⏱️ 专注定时</button>
        </div>
      </div>
    </section>

    <!-- 多轨推子矩阵 -->
    <section class="mixer-channels-grid" id="mixer-channels-grid" aria-label="多轨声景推子列表"></section>
  `;const n=s.querySelector("#mixer-scope-canvas"),a=s.querySelector("#mixer-db-readout"),r=s.querySelector("#mixer-active-count"),c=s.querySelector("#viz-wave-btn"),m=s.querySelector("#viz-spec-btn"),o=s.querySelector("#mixer-master-vol"),d=s.querySelector("#mixer-master-val"),h=s.querySelector("#mixer-warmth"),v=s.querySelector("#mixer-warmth-val"),u=s.querySelector("#mixer-channels-grid"),i=s.querySelector("#mixer-save-form"),l=Be(n,f=>{a.textContent=f});c.addEventListener("click",()=>p.setVizMode("wave")),m.addEventListener("click",()=>p.setVizMode("spectrum")),o.addEventListener("input",()=>{p.setMasterVolume(Number(o.value)/100)}),h.addEventListener("input",()=>{p.setWarmth(Number(h.value)/100)}),s.querySelector("#mixer-mute-btn").addEventListener("click",()=>{p.toggleMuteOrStartDefault()}),s.querySelector("#mixer-clear-btn").addEventListener("click",()=>p.clearAllTracks()),s.querySelector("#mixer-focus-btn").addEventListener("click",()=>$("focus")),s.querySelector("#mixer-share-btn").addEventListener("click",async()=>{const f=p.encodeCurrentMixParam();if(!f){S("请先开启至少 1 条声轨再生成分享链接","error");return}const b=le("mixer",{mix:f});try{await navigator.clipboard.writeText(b),S("已复制当前混音直达链接，发给好友点开即听 🔗","success")}catch{S(b)}}),s.querySelector("#mixer-save-open").addEventListener("click",()=>{i.hidden=!i.hidden,i.hidden||s.querySelector("#mixer-recipe-name").focus()}),s.querySelector("#mixer-save-cancel").addEventListener("click",()=>{i.hidden=!0}),i.addEventListener("submit",f=>{f.preventDefault();const b=s.querySelector("#mixer-recipe-name"),w=s.querySelector("#mixer-recipe-tag");p.saveCurrentMixAsRecipe(b.value,w.value)&&(i.reset(),i.hidden=!0)});const y=()=>{const f=p.getAllTracks(),b=p.getActiveTracks();r.textContent=`${b.length} / ${f.length} 轨运行`,c.classList.toggle("is-active",p.vizMode==="wave"),m.classList.toggle("is-active",p.vizMode==="spectrum");const w=Math.round(p.masterVolume*100);o.value=String(w),d.textContent=`${w}%`;const x=Math.round(p.warmth*100);h.value=String(x),v.textContent=x<15?"通透":x<60?`柔和 ${x}%`:`暖绒助眠 ${x}%`,u.innerHTML=f.map(k=>{const T=p.getTrackState(k.id),q=p.soloTrackId===k.id,A=Math.round(T.volume*100),C=Math.round(T.pan*100),E=Y[k.id]||Y.custom;return`
          <article class="surface-card channel-card ${T.active?"is-active":""}" data-channel-id="${P(k.id)}">
            <div class="channel-top">
              <button class="channel-power-btn ${T.active?"is-on":""}" data-ch-toggle="${P(k.id)}" type="button" title="开关此声轨">
                <svg viewBox="0 0 18 18" width="18" height="18" fill="none">${E}</svg>
              </button>
              <div class="channel-meta">
                <div class="channel-name-row">
                  <strong class="channel-name">${P(k.name)}</strong>
                  <span class="badge-pill badge-subtle">${Z[k.category].label}</span>
                </div>
                <div class="channel-sub">${P(k.location)} · ${P(k.weather)}</div>
              </div>
              <button
                class="solo-btn ${q?"is-solo":""}"
                data-ch-solo="${P(k.id)}"
                type="button"
                title="独奏试听 Solo"
              >S</button>
            </div>

            <div class="channel-faders">
              <div class="fader-row">
                <span class="fader-tag">VOL</span>
                <input class="studio-slider" data-ch-vol="${P(k.id)}" type="range" min="0" max="100" value="${A}" />
                <span class="mono-num fader-num">${T.active?`${A}%`:"OFF"}</span>
              </div>
              <div class="fader-row">
                <span class="fader-tag">PAN</span>
                <input class="studio-slider slider-pan" data-ch-pan="${P(k.id)}" type="range" min="-100" max="100" value="${C}" />
                <span class="mono-num fader-num">${$e(T.pan)}</span>
              </div>
            </div>
          </article>
        `}).join("")};u.addEventListener("click",f=>{const b=f.target.closest("[data-ch-toggle]");if(b){p.toggleTrack(b.dataset.chToggle);return}const w=f.target.closest("[data-ch-solo]");w&&p.toggleSolo(w.dataset.chSolo)}),u.addEventListener("input",f=>{const b=f.target;b.dataset.chVol?p.setTrackVolume(b.dataset.chVol,Number(b.value)/100):b.dataset.chPan&&p.setTrackPan(b.dataset.chPan,Number(b.value)/100)}),y();const g=p.subscribe(y);return()=>{l(),g()}}function B(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function Ve(s){s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">场景配方与私人声景档案</h2>
        <p class="page-desc">一键唤醒 6 组精选城市生活瞬间，管理你的个人混音配方与已收录的角落录音，并支持 JSON 跨设备备份。</p>
      </div>
      <div class="page-head-actions">
        <button id="scenes-export-btn" class="btn btn-outline btn-sm" type="button">💾 导出配方备份</button>
        <button id="scenes-import-btn" class="btn btn-outline btn-sm" type="button">📂 导入备份</button>
        <input id="scenes-import-file" type="file" accept="application/json" hidden />
      </div>
    </div>

    <!-- 内置 6 组精选配方 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>✨ 策展生活场景配方（6 组）</h3>
        <span class="mono-num">一键多轨联动</span>
      </div>
      <div id="builtin-recipes-grid" class="recipes-grid"></div>
    </section>

    <!-- 我的专属配方 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>🔖 我的专属配方</h3>
        <button id="scenes-save-current" class="btn btn-soft btn-sm" type="button">＋ 保存当前正在播放的混音</button>
      </div>
      <form id="scenes-save-form" class="surface-card inline-save-bar" hidden>
        <input id="scenes-recipe-name" class="studio-input" type="text" placeholder="配方名称，如：凌晨两点写周报" maxlength="24" required />
        <input id="scenes-recipe-tag" class="studio-input" style="max-width:150px;" type="text" placeholder="氛围标签" maxlength="10" />
        <button class="btn btn-primary btn-sm" type="submit">保存</button>
        <button id="scenes-save-cancel" class="btn btn-ghost btn-sm" type="button">取消</button>
      </form>
      <div id="user-recipes-grid" class="recipes-grid"></div>
    </section>

    <!-- 我的自定义收录地标 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>🎙️ 我的角落收录档案（IndexedDB 本地高清存储）</h3>
        <button id="scenes-go-collect" class="btn btn-primary btn-sm" type="button">＋ 收录新声景</button>
      </div>
      <div id="custom-tracks-grid" class="recipes-grid"></div>
    </section>
  `;const t=s.querySelector("#builtin-recipes-grid"),e=s.querySelector("#user-recipes-grid"),n=s.querySelector("#custom-tracks-grid"),a=s.querySelector("#scenes-save-form"),r=s.querySelector("#scenes-import-file"),c=o=>{const d=p.activePresetId===o.id,h=Object.entries(o.mix).map(([v,u])=>{const i=p.getTrackById(v),l=Math.round(u*100);return`
          <div class="mix-bar-row">
            <span>${B(i?.shortName??v)}</span>
            <div class="mix-bar-track"><div class="mix-bar-fill" style="width:${l}%"></div></div>
            <span class="mono-num">${l}%</span>
          </div>
        `}).join("");return`
      <article class="surface-card recipe-card ${d?"is-active":""}">
        <div class="recipe-card-top">
          <span class="badge-pill">${B(o.tag||"场景")}</span>
          ${d?'<span class="live-chip">● 正在播放</span>':""}
        </div>
        <h4 class="recipe-card-title">${B(o.name)}</h4>
        <p class="recipe-card-desc">${B(o.desc)}</p>
        <div class="mix-bars">${h}</div>
        <div class="recipe-card-actions">
          <button class="btn ${d?"btn-accent-live":"btn-primary"} btn-sm" data-apply-recipe="${B(o.id)}" type="button">
            ${d?"重新加载":"▶ 一键启声"}
          </button>
          <button class="btn btn-soft btn-sm" data-share-recipe="${B(o.id)}" type="button">🔗 分享</button>
          ${o.isCustom?`<button class="btn btn-ghost btn-sm" data-del-recipe="${B(o.id)}" type="button">删除</button>`:""}
        </div>
      </article>
    `},m=()=>{t.innerHTML=N.map(c).join(""),p.savedRecipes.length===0?e.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">还没有保存的个人配方。去「混音台」调出你喜欢的比例，点一下「＋ 保存为配方」即可随时复用。</p>
        </div>
      `:e.innerHTML=p.savedRecipes.map(c).join(""),p.customTracks.length===0?n.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">尚未收录自定义角落声景。支持麦克风现场录制 20 秒或上传本地短音频，存入 IndexedDB 持久循环播放。</p>
        </div>
      `:n.innerHTML=p.customTracks.map(o=>{const d=p.getTrackState(o.id);return`
            <article class="surface-card recipe-card ${d.active?"is-active":""}">
              <div class="recipe-card-top">
                <span class="badge-pill">自定义收录</span>
                <span class="mono-num">${B(o.timeOfDay)} · ${B(o.weather)}</span>
              </div>
              <h4 class="recipe-card-title">${B(o.name)}</h4>
              <p class="recipe-card-desc">📍 ${B(o.location)} — ${B(o.story)}</p>
              <div class="recipe-card-actions">
                <button class="btn ${d.active?"btn-accent-live":"btn-primary"} btn-sm" data-play-custom="${B(o.id)}" type="button">
                  ${d.active?"❚❚ 暂停":"▶ 播放"}
                </button>
                <button class="btn btn-soft btn-sm" data-locate-custom="${B(o.id)}" type="button">🗺️ 地图定位</button>
                <button class="btn btn-ghost btn-sm" data-del-custom="${B(o.id)}" type="button">删除</button>
              </div>
            </article>
          `}).join("")};return s.addEventListener("click",async o=>{const d=o.target,h=d.closest("[data-apply-recipe]");if(h){const g=h.dataset.applyRecipe,b=[...N,...p.savedRecipes].find(w=>w.id===g);b&&(await p.applyRecipe(b),S(`已唤醒场景配方「${b.name}」`,"success"));return}const v=d.closest("[data-share-recipe]");if(v){const g=v.dataset.shareRecipe,b=[...N,...p.savedRecipes].find(w=>w.id===g);if(b){const w=Object.entries(b.mix).map(([k,T])=>`${k}:${Math.round(T*100)}`).join(","),x=le("mixer",{mix:w});try{await navigator.clipboard.writeText(x),S(`已复制「${b.name}」分享链接 🔗`,"success")}catch{S(x)}}return}const u=d.closest("[data-del-recipe]");if(u){p.deleteSavedRecipe(u.dataset.delRecipe);return}const i=d.closest("[data-play-custom]");if(i){await p.toggleTrack(i.dataset.playCustom);return}const l=d.closest("[data-locate-custom]");if(l){p.selectedMapTrackId=l.dataset.locateCustom,$("map");return}const y=d.closest("[data-del-custom]");y&&await p.removeCustomTrack(y.dataset.delCustom)}),s.querySelector("#scenes-save-current").addEventListener("click",()=>{a.hidden=!a.hidden}),s.querySelector("#scenes-save-cancel").addEventListener("click",()=>{a.hidden=!0}),a.addEventListener("submit",o=>{o.preventDefault();const d=s.querySelector("#scenes-recipe-name").value,h=s.querySelector("#scenes-recipe-tag").value;p.saveCurrentMixAsRecipe(d,h)&&(a.reset(),a.hidden=!0)}),s.querySelector("#scenes-go-collect").addEventListener("click",()=>$("collect")),s.querySelector("#scenes-export-btn").addEventListener("click",()=>{const o=new Blob([p.exportBackupJson()],{type:"application/json;charset=utf-8"}),d=URL.createObjectURL(o),h=document.createElement("a");h.href=d,h.download=`角落留声机-配方备份-${new Date().toISOString().slice(0,10)}.json`,h.click(),URL.revokeObjectURL(d),S("💾 已导出声景配方与偏好备份","success")}),s.querySelector("#scenes-import-btn").addEventListener("click",()=>r.click()),r.addEventListener("change",async()=>{const o=r.files?.[0];if(o)try{p.importBackupJson(await o.text()),S("📂 备份已导入恢复","success")}catch{S("备份文件格式无效，请选择本应用导出的 JSON 文件","error")}finally{r.value=""}}),m(),p.subscribe(m)}function Re(s){const t=Math.floor(s/60),e=s%60;return`${String(t).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function Pe(s){let t=p.timer.mode||"focus";s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">专注与助眠声场室</h2>
        <p class="page-desc">屏蔽多余控件的极简呼吸空间。定时结束前 7 秒自动执行平滑淡出，不惊扰你的心流或浅眠。</p>
      </div>
      <div class="segmented-switch" role="group" aria-label="定时模式">
        <button id="mode-focus-btn" class="seg-btn ${t==="focus"?"is-active":""}" type="button">🍅 番茄专注</button>
        <button id="mode-sleep-btn" class="seg-btn ${t==="sleep"?"is-active":""}" type="button">🌙 助眠渐隐</button>
      </div>
    </div>

    <div class="surface-card focus-sanctuary">
      <div class="focus-orb-stage">
        <canvas id="focus-orb-canvas" width="260" height="260" aria-label="声场呼吸光环"></canvas>
        <div class="focus-clock-overlay">
          <div id="focus-clock-digits" class="focus-digits">00:00</div>
          <div id="focus-clock-state" class="focus-substate">选择时长开始计时</div>
        </div>
      </div>

      <div class="focus-presets-row" role="group" aria-label="快捷计时">
        <button class="timer-pill" data-mins="15" type="button">15 min</button>
        <button class="timer-pill" data-mins="25" type="button">25 min</button>
        <button class="timer-pill" data-mins="45" type="button">45 min</button>
        <button class="timer-pill" data-mins="60" type="button">60 min</button>
      </div>

      <form id="focus-custom-form" class="focus-custom-row">
        <label for="focus-custom-mins" class="sr-only">自定义分钟数</label>
        <input id="focus-custom-mins" class="studio-input" style="max-width:130px; text-align:center;" type="number" min="1" max="180" value="30" />
        <span class="mono-num">分钟</span>
        <button class="btn btn-primary btn-sm" type="submit">开始自定义计时</button>
        <button id="focus-stop-btn" class="btn btn-outline btn-sm" type="button" disabled>停止计时</button>
      </form>

      <div class="focus-quick-scenes">
        <span class="mono-tag">快速切换背景声景</span>
        <div id="focus-scene-chips" class="pill-group" style="justify-content:center;"></div>
      </div>
    </div>
  `;const e=s.querySelector("#focus-orb-canvas"),n=s.querySelector("#focus-clock-digits"),a=s.querySelector("#focus-clock-state"),r=s.querySelector("#focus-stop-btn"),c=s.querySelector("#mode-focus-btn"),m=s.querySelector("#mode-sleep-btn"),o=s.querySelector("#focus-scene-chips"),d=Le(e);c.addEventListener("click",()=>{t="focus",c.classList.add("is-active"),m.classList.remove("is-active"),p.setWarmth(.15)}),m.addEventListener("click",()=>{t="sleep",m.classList.add("is-active"),c.classList.remove("is-active"),p.setWarmth(.62),S("已自动柔化高频（暖绒助眠滤镜 62%）🌙")}),s.querySelectorAll("[data-mins]").forEach(u=>{u.addEventListener("click",()=>{p.startTimer(Number(u.dataset.mins),t)})}),s.querySelector("#focus-custom-form").addEventListener("submit",u=>{u.preventDefault();const i=s.querySelector("#focus-custom-mins"),l=Math.max(1,Math.min(180,Number(i.value)||25));p.startTimer(l,t)}),r.addEventListener("click",()=>p.cancelTimer(!0)),o.addEventListener("click",u=>{const i=u.target.closest("[data-quick-preset]");if(!i)return;const l=N.find(y=>y.id===i.dataset.quickPreset);l&&(p.applyRecipe(l),S(`已切换声景「${l.name}」`))});const h=()=>{const u=p.timer;if(n.textContent=u.running?Re(u.remainingSeconds):"00:00",r.disabled=!u.running,u.fading)a.textContent="结束前 7 秒 · 声景正在温柔淡出…";else if(u.running)a.textContent=u.mode==="sleep"?"助眠声场运行中 · 安心闭眼":"深度专注中 · 保持呼吸节奏";else{const i=p.getActiveTracks().length;a.textContent=i>0?`${i} 轨播放中 · 选时长定时`:"选择下方时长开启声场定时"}o.innerHTML=N.map(i=>`
      <button
        class="filter-pill ${p.activePresetId===i.id?"is-active":""}"
        data-quick-preset="${i.id}"
        type="button"
      >${i.name}</button>
    `).join("")};h();const v=p.subscribe(h);return()=>{d(),v()}}const X=20,Ge=12*1024*1024;function Ne(s,t){let e=Math.max(40,Math.min(920,Number(t.get("x"))||480)),n=Math.max(40,Math.min(520,Number(t.get("y"))||280)),a=null,r=null,c=null,m=null,o=null,d=0,h=0,v=0;const u=new Date,i=`${String(u.getHours()).padStart(2,"0")}:${String(u.getMinutes()).padStart(2,"0")}`;s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">收录你的专属角落声景</h2>
        <p class="page-desc">用麦克风录下窗外的雨声、街角风铃，或上传一段本地短音频；音频二进制将安全存入 IndexedDB 并立即钉上地图参与多轨混音。</p>
      </div>
      <button id="collect-back-map" class="btn btn-outline btn-sm" type="button">← 返回声景地图</button>
    </div>

    <div class="collect-grid">
      <!-- 左栏：声音采集工作台 -->
      <section class="surface-card collect-panel" aria-label="声音采集">
        <div class="segmented-switch" style="margin-bottom:16px;" role="tablist">
          <button id="tab-mic" class="seg-btn is-active" type="button" role="tab" aria-selected="true">🎙️ 麦克风录制 (≤20s)</button>
          <button id="tab-upload" class="seg-btn" type="button" role="tab" aria-selected="false">📁 上传本地音频</button>
        </div>

        <!-- 麦克风录制面板 -->
        <div id="panel-mic" class="capture-box">
          <div class="rec-header">
            <span class="rec-status-wrap">
              <span id="rec-dot" class="status-led"></span>
              <span id="rec-status">准备就绪 · 点击开始采集环境声</span>
            </span>
            <span id="rec-clock" class="mono-num">00.0s / 20.0s</span>
          </div>

          <div class="level-meter-track" aria-hidden="true">
            <div id="mic-meter-fill" class="level-meter-fill"></div>
          </div>

          <div class="rec-btn-row">
            <button id="btn-rec-start" class="btn btn-primary" type="button">● 开始录音</button>
            <button id="btn-rec-stop" class="btn btn-outline" type="button" disabled>■ 停止录制</button>
            <button id="btn-rec-reset" class="btn btn-ghost btn-sm" type="button" hidden>重录</button>
          </div>

          <div id="rec-error-banner" class="error-banner" hidden></div>
        </div>

        <!-- 本地音频上传面板 -->
        <div id="panel-upload" class="capture-box" hidden>
          <label id="audio-dropzone" class="dropzone-box" for="audio-file-input">
            <input id="audio-file-input" type="file" accept="audio/*" hidden />
            <div style="font-size:1.8rem; margin-bottom:6px;">🎵</div>
            <div style="font-weight:700;">点击选择或拖入一段生活录音</div>
            <div class="page-desc" style="margin-top:4px;">支持 MP3 / WAV / OGG / M4A / WebM（单文件 ≤ 12 MB）</div>
            <div id="upload-file-label" class="mono-num" style="margin-top:10px; color:var(--accent);">尚未选择文件</div>
          </label>
          <div id="upload-error-banner" class="error-banner" hidden></div>
        </div>

        <!-- 试听区 -->
        <div id="preview-box" class="preview-strip" hidden>
          <div class="mono-tag" style="margin-bottom:8px;">声样试听 · 可循环入轨</div>
          <audio id="preview-audio" controls style="width:100%;"></audio>
        </div>

        <!-- 地图落点微调 -->
        <div class="mini-pin-picker">
          <div class="bus-label-row" style="margin-bottom:8px;">
            <span style="font-weight:700; font-size:0.86rem;">📍 地图落点位置（点击微调）</span>
            <span id="collect-coords-text" class="mono-num">${J(e,n)}</span>
          </div>
          <svg id="mini-map-picker" class="mini-map-svg" viewBox="0 0 960 560" role="img" aria-label="点击选择地图标注坐标">
            <rect x="0" y="0" width="960" height="560" fill="var(--map-terrain)" />
            <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="var(--map-water)" />
            <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="var(--map-park)" />
            <path d="M 24 246 L 936 246 M 304 24 L 304 426 M 594 24 L 594 468" stroke="var(--map-road)" stroke-width="10" fill="none" />
            <g id="mini-pin-marker" transform="translate(${e}, ${n})">
              <circle r="22" fill="var(--accent-soft)" />
              <circle r="11" fill="var(--accent)" stroke="#ffffff" stroke-width="3" />
            </g>
          </svg>
        </div>
      </section>

      <!-- 右栏：声音故事元数据表单 -->
      <section class="surface-card collect-panel" aria-label="声景档案信息">
        <h3 style="margin:0 0 14px; font-size:1.05rem; font-weight:800;">✍️ 写下这段声音的城市记忆</h3>
        <form id="collect-meta-form" class="collect-form">
          <div class="form-field">
            <label for="f-title">声音标题 *</label>
            <input id="f-title" class="studio-input" type="text" placeholder="如：修车铺的打气声 / 巷口卖花铃" maxlength="18" required />
          </div>
          <div class="form-field">
            <label for="f-location">角落地点 *</label>
            <input id="f-location" class="studio-input" type="text" placeholder="如：梧桐巷口 · 东侧屋檐" maxlength="24" required />
          </div>

          <div class="form-two-col">
            <div class="form-field">
              <label for="f-weather">天气与氛围</label>
              <select id="f-weather" class="studio-input">
                <option value="微雨傍晚">微雨傍晚</option>
                <option value="晴朗午后">晴朗午后</option>
                <option value="清晨薄雾">清晨薄雾</option>
                <option value="深夜微风">深夜微风</option>
                <option value="寒夜室内">寒夜室内</option>
                <option value="市井黄昏">市井黄昏</option>
              </select>
            </div>
            <div class="form-field">
              <label for="f-time">收录时刻</label>
              <input id="f-time" class="studio-input mono-num" type="text" value="${i}" maxlength="12" />
            </div>
          </div>

          <div class="form-field">
            <label for="f-memory">一句话记忆</label>
            <textarea id="f-memory" class="studio-textarea" rows="4" maxlength="120" placeholder="写下这段声音让你想起的画面、温度或心情..."></textarea>
          </div>

          <div id="form-error-banner" class="error-banner" hidden></div>

          <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:6px;">
            <button id="btn-cancel-collect" class="btn btn-outline" type="button">取消</button>
            <button id="btn-submit-collect" class="btn btn-primary" type="submit" disabled>
              📍 钉上地图并加入混音
            </button>
          </div>
        </form>
      </section>
    </div>
  `;const l=s.querySelector("#tab-mic"),y=s.querySelector("#tab-upload"),g=s.querySelector("#panel-mic"),f=s.querySelector("#panel-upload"),b=s.querySelector("#rec-dot"),w=s.querySelector("#rec-status"),x=s.querySelector("#rec-clock"),k=s.querySelector("#mic-meter-fill"),T=s.querySelector("#btn-rec-start"),q=s.querySelector("#btn-rec-stop"),A=s.querySelector("#btn-rec-reset"),C=s.querySelector("#rec-error-banner"),E=s.querySelector("#upload-error-banner"),O=s.querySelector("#audio-file-input"),ue=s.querySelector("#upload-file-label"),D=s.querySelector("#audio-dropzone"),ee=s.querySelector("#preview-box"),te=s.querySelector("#preview-audio"),F=s.querySelector("#btn-submit-collect"),z=s.querySelector("#form-error-banner"),ne=s.querySelector("#mini-map-picker"),de=s.querySelector("#mini-pin-marker"),me=s.querySelector("#collect-coords-text"),Q=M=>{r&&(URL.revokeObjectURL(r),r=null),a=M,M?(r=URL.createObjectURL(M),te.src=r,ee.hidden=!1,F.disabled=!1):(te.removeAttribute("src"),ee.hidden=!0,F.disabled=!0)},j=()=>{if(h&&(window.clearInterval(h),h=0),d&&(window.cancelAnimationFrame(d),d=0),c&&c.state==="recording")try{c.stop()}catch{}m?.getTracks().forEach(M=>M.stop()),m=null,o&&(o.close(),o=null),k.style.width="0%",b.classList.remove("is-recording")},ae=M=>{l.classList.toggle("is-active",M==="mic"),y.classList.toggle("is-active",M==="upload"),l.setAttribute("aria-selected",String(M==="mic")),y.setAttribute("aria-selected",String(M==="upload")),g.hidden=M!=="mic",f.hidden=M!=="upload",M==="upload"&&j()};l.addEventListener("click",()=>ae("mic")),y.addEventListener("click",()=>ae("upload")),s.querySelector("#collect-back-map").addEventListener("click",()=>$("map")),s.querySelector("#btn-cancel-collect").addEventListener("click",()=>$("map")),T.addEventListener("click",async()=>{if(C.hidden=!0,!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder>"u"){C.hidden=!1,C.textContent="当前浏览器或非 HTTPS 环境不支持麦克风录制，请切换至右侧「上传本地音频」。";return}try{j(),m=await navigator.mediaDevices.getUserMedia({audio:!0});const M=[];c=new MediaRecorder(m),c.ondataavailable=L=>{L.data.size>0&&M.push(L.data)},c.onstop=()=>{const L=new Blob(M,{type:c?.mimeType||"audio/webm"});L.size>0&&(Q(L),w.textContent="录制完成 · 可在下方试听或填写档案",A.hidden=!1),j(),T.disabled=!1,q.disabled=!0};const V=window.AudioContext||window.webkitAudioContext;o=new V;const U=o.createMediaStreamSource(m),I=o.createAnalyser();I.fftSize=256,U.connect(I);const H=new Uint8Array(I.frequencyBinCount),W=()=>{I.getByteFrequencyData(H);const L=H.reduce((pe,he)=>pe+he,0)/H.length;k.style.width=`${Math.min(100,Math.round(L/120*100))}%`,d=window.requestAnimationFrame(W)};W(),c.start(),v=Date.now(),b.classList.add("is-recording"),w.textContent="正在采集现场环境声…",T.disabled=!0,q.disabled=!1,A.hidden=!0,h=window.setInterval(()=>{const L=(Date.now()-v)/1e3;x.textContent=`${Math.min(X,L).toFixed(1)}s / ${X.toFixed(1)}s`,L>=X&&c?.stop()},100)}catch(M){j(),C.hidden=!1,C.textContent=M instanceof DOMException&&M.name==="NotAllowedError"?"麦克风权限被拒绝。请在浏览器地址栏允许麦克风权限，或直接切换「上传本地音频」。":"未检测到可用麦克风设备，建议切换「上传本地音频」导入已有录音。"}}),q.addEventListener("click",()=>{c&&c.state==="recording"&&c.stop()}),A.addEventListener("click",()=>{Q(null),x.textContent="00.0s / 20.0s",w.textContent="准备就绪 · 点击开始采集环境声",A.hidden=!0});const se=M=>{if(E.hidden=!0,!!M){if(!M.type.startsWith("audio/")){E.hidden=!1,E.textContent=`不支持的文件类型（${M.name}），请选择 MP3 / WAV / OGG / M4A / WebM 音频文件。`;return}if(M.size>Ge){E.hidden=!1,E.textContent=`音频文件超过 12 MB 上限（当前 ${(M.size/1024/1024).toFixed(1)} MB），请裁剪为 30 秒以内短循环片段。`;return}ue.textContent=`已载入：${M.name} (${(M.size/1024).toFixed(0)} KB)`,Q(M),S("音频载入成功，可先试听再钉上地图","success")}};return O.addEventListener("change",()=>{se(O.files?.[0]),O.value=""}),D.addEventListener("dragover",M=>{M.preventDefault(),D.classList.add("is-drag")}),D.addEventListener("dragleave",()=>D.classList.remove("is-drag")),D.addEventListener("drop",M=>{M.preventDefault(),D.classList.remove("is-drag"),se(M.dataTransfer?.files?.[0])}),ne.addEventListener("click",M=>{const V=ne.getBoundingClientRect();e=Math.max(40,Math.min(920,Math.round((M.clientX-V.left)/V.width*960))),n=Math.max(40,Math.min(520,Math.round((M.clientY-V.top)/V.height*560))),de.setAttribute("transform",`translate(${e}, ${n})`),me.textContent=J(e,n)}),s.querySelector("#collect-meta-form").addEventListener("submit",async M=>{if(M.preventDefault(),z.hidden=!0,!a){z.hidden=!1,z.textContent="请先完成麦克风录音或上传一段音频文件。";return}const V=s.querySelector("#f-title").value.trim(),U=s.querySelector("#f-location").value.trim(),I=s.querySelector("#f-weather").value,H=s.querySelector("#f-time").value.trim()||i,W=s.querySelector("#f-memory").value.trim()||`收录于 ${U} 的一段城市生活声景记忆。`;F.disabled=!0,F.textContent="正在写入声景档案…";try{await p.addCustomTrack({name:V,shortName:V.slice(0,6),location:U,weather:I,timeOfDay:H,story:W,mapX:e,mapY:n},a),S(`已将「${V}」钉上声景地图并加入混音！`,"success"),$("map")}catch(L){z.hidden=!1,z.textContent=L instanceof Error?L.message:"保存失败，请检查浏览器存储权限。",F.disabled=!1,F.textContent="📍 钉上地图并加入混音"}}),()=>{j(),r&&URL.revokeObjectURL(r)}}let G=null;function ce(){const{route:s,params:t}=ve(window.location.hash),e=document.getElementById("route-outlet");if(e){switch(G&&(G(),G=null),document.querySelectorAll("[data-route-link]").forEach(n=>{const a=n.dataset.routeLink===s;n.classList.toggle("is-active",a),n.setAttribute("aria-current",a?"page":"false")}),e.classList.remove("route-enter"),e.offsetWidth,e.classList.add("route-enter"),s){case"map":G=Ce(e);break;case"mixer":G=Ee(e,t);break;case"scenes":G=Ve(e);break;case"focus":G=Pe(e);break;case"collect":G=Ne(e,t);break}window.scrollTo({top:0,behavior:"instant"})}}function oe(){const s=p.getActiveTracks().length,t=document.getElementById("nav-mixer-badge");t&&(t.textContent=String(s),t.hidden=s===0);const e=document.getElementById("btn-theme-toggle");e&&(e.textContent=p.theme==="dark"?"☀️":"🌙",e.title=p.theme==="dark"?"切换至晨雾亮色主题":"切换至夜幕暗色主题")}async function _e(){await p.initAsync();const s=document.getElementById("global-audio-dock");s&&Ae(s),p.subscribe(oe),oe(),document.getElementById("btn-theme-toggle")?.addEventListener("click",()=>{p.applyTheme(p.theme==="dark"?"light":"dark")}),window.addEventListener("hashchange",ce),document.addEventListener("keydown",t=>{const e=(document.activeElement?.tagName||"").toUpperCase();if(e==="INPUT"||e==="TEXTAREA"||e==="SELECT")return;if(t.code==="Space"){t.preventDefault(),p.toggleMuteOrStartDefault();return}const n={1:"map",2:"mixer",3:"scenes",4:"focus",5:"collect"};n[t.key]&&!t.metaKey&&!t.ctrlKey&&!t.altKey&&$(n[t.key])}),window.location.hash?ce():window.location.hash="#/map"}_e();

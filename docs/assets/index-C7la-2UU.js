(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))a(n);new MutationObserver(n=>{for(const i of n)if(i.type==="childList")for(const r of i.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&a(r)}).observe(document,{childList:!0,subtree:!0});function e(n){const i={};return n.integrity&&(i.integrity=n.integrity),n.referrerPolicy&&(i.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?i.credentials="include":n.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function a(n){if(n.ep)return;n.ep=!0;const i=e(n);fetch(n.href,i)}})();const _e=new Set(["map","mixer","scenes","focus","collect"]);function Fe(s=window.location.hash){const t=s.replace(/^#\/?/,"").trim(),[e,a=""]=t.split("?"),n=(e||"map").toLowerCase();return{route:_e.has(n)?n:"map",params:new URLSearchParams(a)}}function O(s,t){const e=new URLSearchParams;t&&Object.entries(t).forEach(([i,r])=>{e.set(i,String(r))});const a=e.toString(),n=`#/${s}${a?`?${a}`:""}`;window.location.hash!==n?window.location.hash=n:window.dispatchEvent(new HashChangeEvent("hashchange"))}function Re(s,t){const e=new URL(window.location.href);e.search="";const a=t?new URLSearchParams(t).toString():"";return e.hash=`#/${s}${a?`?${a}`:""}`,e.toString()}class De{ctx=null;masterBus=null;warmthFilter=null;dryGain=null;reverbConvolver=null;wetGain=null;masterGain=null;muteGain=null;compressor=null;analyser=null;noiseBuffers=null;tracks=new Map;customBuffers=new Map;customSources=new Map;masterVolume=.8;warmthAmount=0;reverbAmount=.18;isMuted=!1;fadeTimerId=null;timeDomainBuffer=null;frequencyBuffer=null;async ensureContext(){if(!this.ctx){const t=window.AudioContext||window.webkitAudioContext;if(!t)throw new Error("当前浏览器不支持 Web Audio API，请更换现代浏览器体验");this.ctx=new t,this.masterBus=this.ctx.createGain(),this.masterBus.gain.value=1,this.warmthFilter=this.ctx.createBiquadFilter(),this.warmthFilter.type="lowpass",this.warmthFilter.frequency.value=this._warmthToHz(this.warmthAmount),this.warmthFilter.Q.value=.65,this.dryGain=this.ctx.createGain(),this.dryGain.gain.value=1-this.reverbAmount*.25,this.reverbConvolver=this.ctx.createConvolver(),this.reverbConvolver.buffer=this._createReverbImpulse(this.ctx,2.2,2.8),this.wetGain=this.ctx.createGain(),this.wetGain.gain.value=this.reverbAmount*.55,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.masterVolume,this.muteGain=this.ctx.createGain(),this.muteGain.gain.value=this.isMuted?0:1,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=18,this.compressor.ratio.value=3.5,this.compressor.attack.value=.008,this.compressor.release.value=.22,this.analyser=this.ctx.createAnalyser(),this.analyser.fftSize=2048,this.analyser.smoothingTimeConstant=.82,this.masterBus.connect(this.warmthFilter),this.warmthFilter.connect(this.dryGain),this.dryGain.connect(this.masterGain),this.warmthFilter.connect(this.reverbConvolver),this.reverbConvolver.connect(this.wetGain),this.wetGain.connect(this.masterGain),this.masterGain.connect(this.muteGain),this.muteGain.connect(this.compressor),this.compressor.connect(this.analyser),this.analyser.connect(this.ctx.destination),this.timeDomainBuffer=new Uint8Array(new ArrayBuffer(this.analyser.fftSize)),this.frequencyBuffer=new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount)),this.noiseBuffers=this._createNoiseBuffers(this.ctx)}return this.ctx.state==="suspended"&&await this.ctx.resume(),this.ctx}_createReverbImpulse(t,e,a){const n=Math.floor(t.sampleRate*e),i=t.createBuffer(2,n,t.sampleRate);for(let r=0;r<2;r++){const c=i.getChannelData(r);for(let l=0;l<n;l++){const g=Math.pow(1-l/n,a);c[l]=(Math.random()*2-1)*g*.45}}return i}_warmthToHz(t){const e=Math.max(0,Math.min(1,t));return Math.round(18e3*Math.pow(1500/18e3,e))}_createNoiseBuffers(t){const e=t.sampleRate,n=e*5,i=Math.floor(e*.15),r=d=>{const p=t.createBuffer(2,n,e);for(let h=0;h<2;h++){const u=p.getChannelData(h);d(u,n);for(let v=0;v<i;v++){const f=v/i,o=n-i+v;u[o]=u[o]*(1-f)+u[v]*f}}return p},c=r((d,p)=>{for(let h=0;h<p;h++)d[h]=Math.random()*2-1}),l=r((d,p)=>{let h=0,u=0,v=0,f=0,o=0,m=0,y=0;for(let w=0;w<p;w++){const k=Math.random()*2-1;h=.99886*h+k*.0555179,u=.99332*u+k*.0750759,v=.969*v+k*.153852,f=.8665*f+k*.3104856,o=.55*o+k*.5329522,m=-.7616*m-k*.016898;const T=(h+u+v+f+o+m+y+k*.5362)*.11;y=k*.115926,d[w]=Math.max(-1,Math.min(1,T))}}),g=r((d,p)=>{let h=0;for(let u=0;u<p;u++){const v=Math.random()*2-1;h=(h+.02*v)/1.02,d[u]=Math.max(-1,Math.min(1,h*3.2))}});return{white:c,pink:l,brown:g}}_loopNoise(t,e=1){const n=this.ctx.createBufferSource();return n.buffer=this.noiseBuffers[t],n.loop=!0,n.playbackRate.value=e,n}_createPanner(t=0){if(!this.ctx||typeof this.ctx.createStereoPanner!="function")return null;const e=this.ctx.createStereoPanner();return e.pan.value=Math.max(-1,Math.min(1,t)),e}registerCustomAudio(t,e){this.customSources.set(t,e),this.customBuffers.delete(t)}removeCustomTrack(t){this.stopTrack(t),this.customSources.delete(t),this.customBuffers.delete(t)}async _getCustomBuffer(t){const e=this.customBuffers.get(t);if(e)return e;const a=this.customSources.get(t);if(!a)throw new Error(`找不到自定义音频资源：${t}`);const n=await this.ensureContext();let i;a instanceof Blob?i=await a.arrayBuffer():i=await(await fetch(a)).arrayBuffer();const r=await n.decodeAudioData(i.slice(0));return this.customBuffers.set(t,r),r}async setTrackState(t,e,a=.6,n=0){const i=Math.max(0,Math.min(1,Number(a)||0)),r=Math.max(-1,Math.min(1,Number(n)||0));if(!e||i<=.001){this.stopTrack(t);return}const c=await this.ensureContext();this.cancelFadeOut(),this.masterGain&&this.masterGain.gain.value<.005&&this.masterVolume>0&&(this.masterGain.gain.cancelScheduledValues(c.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,c.currentTime,.12));const l=this.tracks.get(t);if(l&&l.active){l.volume=i,l.pan=r,l.gainNode.gain.setTargetAtTime(i,c.currentTime,.08),l.panNode&&l.panNode.pan.setTargetAtTime(r,c.currentTime,.08);return}const g=c.createGain();g.gain.setValueAtTime(1e-4,c.currentTime);const d=this._createPanner(r);d?(g.connect(d),d.connect(this.masterBus)):g.connect(this.masterBus);let p=null;if(this.customSources.has(t)?p=await this._buildCustomTrack(t,g):p=this._buildProceduralTrack(t,g),!p){g.disconnect(),d?.disconnect();return}g.gain.setTargetAtTime(i,c.currentTime,.24),this.tracks.set(t,{active:!0,volume:i,pan:r,gainNode:g,panNode:d,stopFn:p})}setTrackPan(t,e){const a=this.tracks.get(t);if(!a||!this.ctx)return;const n=Math.max(-1,Math.min(1,e));a.pan=n,a.panNode&&a.panNode.pan.setTargetAtTime(n,this.ctx.currentTime,.06)}stopTrack(t){const e=this.tracks.get(t);if(!e)return;this.tracks.delete(t);const{gainNode:a,panNode:n,stopFn:i}=e;if(this.ctx){const r=this.ctx.currentTime;try{a.gain.cancelScheduledValues(r),a.gain.setTargetAtTime(1e-4,r,.11)}catch{}window.setTimeout(()=>{try{i()}catch{}try{a.disconnect(),n?.disconnect()}catch{}},380)}else i()}stopAll(){for(const t of Array.from(this.tracks.keys()))this.stopTrack(t)}setMasterVolume(t){this.masterVolume=Math.max(0,Math.min(1,Number(t)||0)),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,this.ctx.currentTime,.06))}setWarmth(t){this.warmthAmount=Math.max(0,Math.min(1,Number(t)||0)),this.ctx&&this.warmthFilter&&this.warmthFilter.frequency.setTargetAtTime(this._warmthToHz(this.warmthAmount),this.ctx.currentTime,.12)}setReverb(t){if(this.reverbAmount=Math.max(0,Math.min(1,Number(t)||0)),this.ctx&&this.dryGain&&this.wetGain){const e=this.ctx.currentTime;this.dryGain.gain.setTargetAtTime(1-this.reverbAmount*.25,e,.1),this.wetGain.gain.setTargetAtTime(this.reverbAmount*.55,e,.1)}}setMuted(t){this.isMuted=!!t,this.ctx&&this.muteGain&&(this.muteGain.gain.cancelScheduledValues(this.ctx.currentTime),this.muteGain.gain.setTargetAtTime(this.isMuted?0:1,this.ctx.currentTime,.08))}cancelFadeOut(){if(this.fadeTimerId!==null&&(window.clearTimeout(this.fadeTimerId),this.fadeTimerId=null),this.ctx&&this.masterGain){const t=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(t),this.masterGain.gain.setTargetAtTime(this.masterVolume,t,.1)}}fadeOutAndStop(t=6,e){if(this.cancelFadeOut(),!this.ctx||!this.masterGain||this.tracks.size===0){this.stopAll(),e?.();return}const a=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(a),this.masterGain.gain.setValueAtTime(Math.max(.001,this.masterGain.gain.value),a),this.masterGain.gain.exponentialRampToValueAtTime(1e-4,a+t),this.fadeTimerId=window.setTimeout(()=>{this.fadeTimerId=null,this.stopAll(),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setValueAtTime(this.masterVolume,this.ctx.currentTime)),e?.()},t*1e3+250)}getActiveCount(){return this.tracks.size}getVisualizerData(){if(!this.analyser||!this.timeDomainBuffer||!this.frequencyBuffer)return{timeDomain:null,frequency:null,db:-1/0,rms:0};this.analyser.getByteTimeDomainData(this.timeDomainBuffer),this.analyser.getByteFrequencyData(this.frequencyBuffer);let t=0;const e=this.timeDomainBuffer.length;for(let i=0;i<e;i++){const r=(this.timeDomainBuffer[i]-128)/128;t+=r*r}const a=Math.sqrt(t/e),n=a>2e-4?20*Math.log10(a):-1/0;return{timeDomain:this.timeDomainBuffer,frequency:this.frequencyBuffer,db:n,rms:a}}async _buildCustomTrack(t,e){const a=await this._getCustomBuffer(t),n=this.ctx,i=n.createBufferSource();i.buffer=a,i.loop=!0;const r=n.createBiquadFilter();r.type="lowpass",r.frequency.value=12e3;const c=n.createGain();return c.gain.value=.85,i.connect(r),r.connect(c),c.connect(e),i.start(),()=>this._disposeNodes([i,r,c])}_buildProceduralTrack(t,e){switch(t){case"balcony-rain":return this._synthBalconyRain(e);case"breakfast-steam":return this._synthBreakfastSteam(e);case"late-subway":return this._synthLateSubway(e);case"afternoon-fan":return this._synthAfternoonFan(e);case"winter-hearth":return this._synthWinterHearth(e);case"library-clock":return this._synthLibraryClock(e);case"dusk-river":return this._synthDuskRiver(e);case"midnight-konbini":return this._synthMidnightKonbini(e);case"forest-breeze":return this._synthForestBreeze(e);case"vinyl-study":return this._synthVinylStudy(e);case"temple-chime":return this._synthTempleChime(e);case"night-cat-purr":return this._synthNightCatPurr(e);case"deep-pink-sleep":return this._synthDeepPinkSleep(e);case"distant-thunder":return this._synthDistantThunder(e);case"night-crickets":return this._synthNightCrickets(e);case"mountain-stream":return this._synthMountainStream(e);case"sleeper-train":return this._synthSleeperTrain(e);case"singing-bowl":return this._synthSingingBowl(e);default:return null}}_synthBalconyRain(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",1),c=e.createBiquadFilter();c.type="highpass",c.frequency.value=260;const l=e.createBiquadFilter();l.type="bandpass",l.frequency.value=1250,l.Q.value=.52;const g=e.createGain();g.gain.value=.34,r.connect(c),c.connect(l),l.connect(g),g.connect(t),r.start(),a.push(r,c,l,g);const d=this._loopNoise("brown",.9),p=e.createBiquadFilter();p.type="lowpass",p.frequency.value=230;const h=e.createGain();h.gain.value=.22,d.connect(p),p.connect(h),h.connect(t),d.start(),a.push(d,p,h);const u=()=>{if(!n||!this.ctx)return;const v=e.currentTime,f=e.createOscillator(),o=e.createGain(),m=e.createBiquadFilter(),y=this._createPanner((Math.random()*2-1)*.72),w=480+Math.random()*1250;f.type="sine",f.frequency.setValueAtTime(w*1.18,v),f.frequency.exponentialRampToValueAtTime(w,v+.032),m.type="bandpass",m.frequency.value=w,m.Q.value=2.4;const k=.025+Math.random()*.055,T=.035+Math.random()*.055;o.gain.setValueAtTime(1e-4,v),o.gain.linearRampToValueAtTime(k,v+.003),o.gain.exponentialRampToValueAtTime(1e-4,v+T),f.connect(m),m.connect(o),y?(o.connect(y),y.connect(t)):o.connect(t),f.start(v),f.stop(v+T+.02),i=window.setTimeout(u,75+Math.random()*290)};return u(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthBreakfastSteam(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",1.12),c=e.createBiquadFilter();c.type="bandpass",c.frequency.value=1680,c.Q.value=.85;const l=e.createGain();l.gain.value=.19;const g=e.createOscillator();g.type="sine",g.frequency.value=.21;const d=e.createGain();d.gain.value=.065,g.connect(d),d.connect(l.gain),r.connect(c),c.connect(l),l.connect(t),r.start(),g.start(),a.push(r,c,l,g,d);const p=this._loopNoise("brown",1),h=e.createBiquadFilter();h.type="bandpass",h.frequency.value=310,h.Q.value=.75;const u=e.createGain();u.gain.value=.26,p.connect(h),h.connect(u),u.connect(t),p.start(),a.push(p,h,u);const v=(o=0)=>{if(!n||!this.ctx)return;const m=e.currentTime+o,y=2250+Math.random()*1450,w=this._createPanner((Math.random()*2-1)*.65),k=w||t;w&&w.connect(t),[1,1.52].forEach((T,S)=>{const q=e.createOscillator(),x=e.createGain();q.type="sine",q.frequency.setValueAtTime(y*T,m);const M=(S===0?.032:.015)*(.65+Math.random()*.5),B=S===0?.14:.09;x.gain.setValueAtTime(1e-4,m),x.gain.linearRampToValueAtTime(M,m+.0025),x.gain.exponentialRampToValueAtTime(1e-4,m+B),q.connect(x),x.connect(k),q.start(m),q.stop(m+B+.02)})},f=()=>{n&&(v(0),Math.random()<.42&&v(.14+Math.random()*.12),i=window.setTimeout(f,2400+Math.random()*4400))};return i=window.setTimeout(f,900),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthLateSubway(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("brown",.85),c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=160,c.Q.value=1.2;const l=e.createGain();l.gain.value=.42,r.connect(c),c.connect(l),l.connect(t),r.start(),a.push(r,c,l);const g=e.createOscillator();g.type="sine",g.frequency.value=57;const d=e.createOscillator();d.type="triangle",d.frequency.value=114;const p=e.createBiquadFilter();p.type="lowpass",p.frequency.value=180;const h=e.createGain();h.gain.value=.055,g.connect(p),d.connect(p),p.connect(h),h.connect(t),g.start(),d.start(),a.push(g,d,p,h);const u=this._loopNoise("pink",1),v=e.createBiquadFilter();v.type="bandpass",v.frequency.value=390,v.Q.value=1.25;const f=e.createOscillator();f.type="sine",f.frequency.value=.085;const o=e.createGain();o.gain.value=145,f.connect(o),o.connect(v.frequency);const m=e.createGain();m.gain.value=.16,u.connect(v),v.connect(m),m.connect(t),u.start(),f.start(),a.push(u,v,f,o,m);const y=(k,T)=>{if(!n||!this.ctx)return;const S=e.currentTime+k,q=e.createOscillator(),x=e.createGain();q.type="triangle",q.frequency.setValueAtTime(140*T,S),q.frequency.exponentialRampToValueAtTime(52*T,S+.075),x.gain.setValueAtTime(1e-4,S),x.gain.linearRampToValueAtTime(.14,S+.006),x.gain.exponentialRampToValueAtTime(1e-4,S+.09);const M=e.createBiquadFilter();M.type="lowpass",M.frequency.value=320,q.connect(M),M.connect(x),x.connect(t),q.start(S),q.stop(S+.11)},w=()=>{if(n){if(y(0,1),y(.165,.92),Math.random()<.25&&this.ctx){const k=e.currentTime,T=e.createOscillator(),S=e.createGain();T.type="sine",T.frequency.setValueAtTime(470+Math.random()*80,k),T.frequency.linearRampToValueAtTime(430+Math.random()*50,k+1.8),S.gain.setValueAtTime(1e-4,k),S.gain.linearRampToValueAtTime(.012,k+.65),S.gain.exponentialRampToValueAtTime(1e-4,k+1.85),T.connect(S),S.connect(t),T.start(k),T.stop(k+1.9)}i=window.setTimeout(w,1320+Math.random()*190)}};return w(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthAfternoonFan(t){const e=this.ctx,a=[],n=this._loopNoise("brown",1.05),i=e.createBiquadFilter();i.type="lowpass",i.frequency.value=265;const r=e.createOscillator();r.type="sine",r.frequency.value=96;const c=e.createGain();c.gain.value=.04;const l=e.createGain();l.gain.value=.34;const g=e.createOscillator();g.type="sine",g.frequency.value=5.6;const d=e.createGain();d.gain.value=.04,g.connect(d),d.connect(l.gain);const p=this._createPanner(0),h=e.createOscillator();h.type="sine",h.frequency.value=.135;const u=e.createGain();u.gain.value=.58,p&&(h.connect(u),u.connect(p.pan));const v=e.createGain();v.gain.value=.06,h.connect(v),v.connect(l.gain),n.connect(i),i.connect(l),r.connect(c),c.connect(l),p?(l.connect(p),p.connect(t),a.push(p)):l.connect(t),n.start(),r.start(),g.start(),h.start(),a.push(n,i,r,c,l,g,d,h,u,v);const f=this._loopNoise("white",1),o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=4650,o.Q.value=5.2;const m=e.createBiquadFilter();m.type="bandpass",m.frequency.value=5950,m.Q.value=6;const y=e.createGain();y.gain.value=.032;const w=e.createOscillator();w.frequency.value=13.5;const k=e.createGain();k.gain.value=.011,w.connect(k),k.connect(y.gain);const T=e.createOscillator();T.frequency.value=.17;const S=e.createGain();return S.gain.value=.018,T.connect(S),S.connect(y.gain),f.connect(o),f.connect(m),o.connect(y),m.connect(y),y.connect(t),f.start(),w.start(),T.start(),a.push(f,o,m,y,w,k,T,S),()=>this._disposeNodes(a)}_synthWinterHearth(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("brown",.88),c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=148;const l=e.createGain();l.gain.value=.4;const g=e.createOscillator();g.frequency.value=.48;const d=e.createGain();d.gain.value=.09,g.connect(d),d.connect(l.gain),r.connect(c),c.connect(l),l.connect(t),r.start(),g.start(),a.push(r,c,l,g,d);const p=this._loopNoise("pink",1),h=e.createBiquadFilter();h.type="bandpass",h.frequency.value=460,h.Q.value=.85;const u=e.createGain();u.gain.value=.13,p.connect(h),h.connect(u),u.connect(t),p.start(),a.push(p,h,u);const v=()=>{if(!n||!this.ctx)return;const f=e.currentTime,o=Math.random()<.22,m=e.createBufferSource();m.buffer=this.noiseBuffers.white;const y=Math.random()*3.5,w=e.createBiquadFilter();w.type="bandpass",w.frequency.value=o?650+Math.random()*450:2300+Math.random()*3200,w.Q.value=o?2.2:1.8;const k=e.createGain(),T=o?.14+Math.random()*.14:.08+Math.random()*.16,S=o?.028:.007+Math.random()*.011;k.gain.setValueAtTime(1e-4,f),k.gain.linearRampToValueAtTime(T,f+.0012),k.gain.exponentialRampToValueAtTime(1e-4,f+S);const q=this._createPanner((Math.random()*2-1)*.65);m.connect(w),w.connect(k),q?(k.connect(q),q.connect(t)):k.connect(t),m.start(f,y,S+.015),i=window.setTimeout(v,90+Math.random()*560)};return v(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthLibraryClock(t){const e=this.ctx,a=[];let n=!0,i=null,r=null,c=!0;const l=this._loopNoise("pink",.92),g=e.createBiquadFilter();g.type="lowpass",g.frequency.value=310;const d=e.createGain();d.gain.value=.075,l.connect(g),g.connect(d),d.connect(t),l.start(),a.push(l,g,d);const p=()=>{if(!n||!this.ctx)return;const u=e.currentTime,v=c?840:655;c=!c;const f=e.createBufferSource();f.buffer=this.noiseBuffers.pink;const o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=v,o.Q.value=4.5;const m=e.createGain();m.gain.setValueAtTime(1e-4,u),m.gain.linearRampToValueAtTime(.22,u+.0025),m.gain.exponentialRampToValueAtTime(1e-4,u+.042);const y=e.createOscillator();y.type="sine",y.frequency.setValueAtTime(v*.95,u),y.frequency.exponentialRampToValueAtTime(v*.72,u+.032);const w=e.createGain();w.gain.setValueAtTime(1e-4,u),w.gain.linearRampToValueAtTime(.055,u+.002),w.gain.exponentialRampToValueAtTime(1e-4,u+.036);const k=this._createPanner(c?-.14:.14),T=k||t;k&&k.connect(t),f.connect(o),o.connect(m),m.connect(T),y.connect(w),w.connect(T),f.start(u,Math.random()*2.5,.06),y.start(u),y.stop(u+.05)};p(),i=window.setInterval(p,1e3);const h=()=>{if(!n||!this.ctx)return;const u=e.currentTime,v=.28+Math.random()*.16,f=e.createBufferSource();f.buffer=this.noiseBuffers.pink;const o=e.createBiquadFilter();o.type="bandpass",o.frequency.setValueAtTime(920,u),o.frequency.exponentialRampToValueAtTime(2400,u+v*.55),o.frequency.exponentialRampToValueAtTime(1100,u+v),o.Q.value=1.6;const m=e.createGain();m.gain.setValueAtTime(1e-4,u),m.gain.linearRampToValueAtTime(.11,u+v*.42),m.gain.exponentialRampToValueAtTime(1e-4,u+v);const y=this._createPanner((Math.random()*2-1)*.45);f.connect(o),o.connect(m),y?(m.connect(y),y.connect(t)):m.connect(t),f.start(u,Math.random()*2.8,v+.04),r=window.setTimeout(h,4800+Math.random()*6800)};return r=window.setTimeout(h,2600),()=>{n=!1,i&&window.clearInterval(i),r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthDuskRiver(t){const e=this.ctx,a=[],n=this._loopNoise("pink",1),i=e.createBiquadFilter();i.type="lowpass",i.frequency.value=620;const r=e.createGain();r.gain.value=.24;const c=e.createOscillator();c.frequency.value=.105;const l=e.createGain();l.gain.value=380,c.connect(l),l.connect(i.frequency);const g=e.createGain();g.gain.value=.13,c.connect(g),g.connect(r.gain),n.connect(i),i.connect(r),r.connect(t),n.start(),c.start(),a.push(n,i,r,c,l,g);const d=this._loopNoise("white",.96),p=e.createBiquadFilter();p.type="bandpass",p.frequency.value=820;const h=e.createGain();h.gain.value=.065;const u=e.createOscillator();u.frequency.value=.072;const v=e.createGain();v.gain.value=.048,u.connect(v),v.connect(h.gain),d.connect(p),p.connect(h),h.connect(t),d.start(),u.start(),a.push(d,p,h,u,v);const f=this._loopNoise("brown",.8),o=e.createBiquadFilter();o.type="lowpass",o.frequency.value=135;const m=e.createGain();return m.gain.value=.2,f.connect(o),o.connect(m),m.connect(t),f.start(),a.push(f,o,m),()=>this._disposeNodes(a)}_synthMidnightKonbini(t){const e=this.ctx,a=[];let n=!0,i=null;const r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=260,r.connect(t),a.push(r),[{freq:60,gain:.075,type:"sine"},{freq:120,gain:.036,type:"sine"},{freq:180,gain:.014,type:"triangle"}].forEach(h=>{const u=e.createOscillator(),v=e.createGain();u.type=h.type,u.frequency.value=h.freq,v.gain.value=h.gain,u.connect(v),v.connect(r),u.start(),a.push(u,v)});const l=this._loopNoise("pink",1),g=e.createBiquadFilter();g.type="lowpass",g.frequency.value=420;const d=e.createGain();d.gain.value=.095,l.connect(g),g.connect(d),d.connect(t),l.start(),a.push(l,g,d);const p=()=>{if(!n||!this.ctx)return;const h=e.currentTime,u=[659.25,523.25,392,523.25],v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=1950;const f=this._createPanner(.28);f?(v.connect(f),f.connect(t)):v.connect(t),u.forEach((o,m)=>{const y=h+m*.27,w=e.createOscillator(),k=e.createGain();w.type="sine",w.frequency.setValueAtTime(o,y),k.gain.setValueAtTime(1e-4,y),k.gain.linearRampToValueAtTime(.036,y+.015),k.gain.exponentialRampToValueAtTime(1e-4,y+.72),w.connect(k),k.connect(v),w.start(y),w.stop(y+.78)}),i=window.setTimeout(p,11500+Math.random()*9500)};return i=window.setTimeout(p,3200),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthForestBreeze(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",1.04),c=e.createBiquadFilter();c.type="bandpass",c.frequency.value=680,c.Q.value=.7;const l=e.createGain();l.gain.value=.22;const g=e.createOscillator();g.frequency.value=.12;const d=e.createGain();d.gain.value=340,g.connect(d),d.connect(c.frequency);const p=e.createGain();p.gain.value=.09,g.connect(p),p.connect(l.gain),r.connect(c),c.connect(l),l.connect(t),r.start(),g.start(),a.push(r,c,l,g,d,p);const h=()=>{if(!n||!this.ctx)return;const u=e.currentTime,v=this._createPanner((Math.random()*2-1)*.75),f=v||t;v&&v.connect(t);const o=2400+Math.random()*900,m=Math.random()<.55?2:3;for(let y=0;y<m;y++){const w=u+y*.19,k=e.createOscillator(),T=e.createGain();k.type="sine",k.frequency.setValueAtTime(o*(1+y*.08),w),k.frequency.exponentialRampToValueAtTime(o*(1.24-y*.04),w+.08),k.frequency.exponentialRampToValueAtTime(o*.94,w+.15),T.gain.setValueAtTime(1e-4,w),T.gain.linearRampToValueAtTime(.024,w+.02),T.gain.exponentialRampToValueAtTime(1e-4,w+.16),k.connect(T),T.connect(f),k.start(w),k.stop(w+.18)}i=window.setTimeout(h,3600+Math.random()*5800)};return i=window.setTimeout(h,1400),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthVinylStudy(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",.96),c=e.createBiquadFilter();c.type="highpass",c.frequency.value=950;const l=e.createBiquadFilter();l.type="lowpass",l.frequency.value=5400;const g=e.createGain();g.gain.value=.11,r.connect(c),c.connect(l),l.connect(g),g.connect(t),r.start(),a.push(r,c,l,g);const d=this._loopNoise("brown",.72),p=e.createBiquadFilter();p.type="lowpass",p.frequency.value=95;const h=e.createGain();h.gain.value=.24,d.connect(p),p.connect(h),h.connect(t),d.start(),a.push(d,p,h);const u=()=>{if(!n||!this.ctx)return;const v=e.currentTime,f=e.createBufferSource();f.buffer=this.noiseBuffers.white;const o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=2800+Math.random()*2400,o.Q.value=2;const m=e.createGain(),y=.045+Math.random()*.075;m.gain.setValueAtTime(1e-4,v),m.gain.linearRampToValueAtTime(y,v+.001),m.gain.exponentialRampToValueAtTime(1e-4,v+.006),f.connect(o),o.connect(m),m.connect(t),f.start(v,Math.random()*4,.01),i=window.setTimeout(u,140+Math.random()*680)};return u(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthTempleChime(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",.94),c=e.createBiquadFilter();c.type="bandpass",c.frequency.value=520,c.Q.value=.65;const l=e.createGain();l.gain.value=.14,r.connect(c),c.connect(l),l.connect(t),r.start(),a.push(r,c,l);const g=[293.66,329.63,392,440,493.88,587.33],d=()=>{if(!n||!this.ctx)return;const p=e.currentTime,h=g[Math.floor(Math.random()*g.length)],u=this._createPanner((Math.random()*2-1)*.55),v=u||t;u&&u.connect(t),[{ratio:1,gain:.055,decay:3.4},{ratio:2.02,gain:.022,decay:2.1},{ratio:3.16,gain:.01,decay:1.3}].forEach(f=>{const o=e.createOscillator(),m=e.createGain();o.type="sine",o.frequency.setValueAtTime(h*f.ratio,p),m.gain.setValueAtTime(1e-4,p),m.gain.linearRampToValueAtTime(f.gain,p+.012),m.gain.exponentialRampToValueAtTime(1e-4,p+f.decay),o.connect(m),m.connect(v),o.start(p),o.stop(p+f.decay+.08)}),i=window.setTimeout(d,3200+Math.random()*5400)};return i=window.setTimeout(d,700),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthNightCatPurr(t){const e=this.ctx,a=[],n=this._loopNoise("brown",.85),i=e.createBiquadFilter();i.type="lowpass",i.frequency.value=185,i.Q.value=1.4;const r=e.createOscillator();r.type="triangle",r.frequency.value=52;const c=e.createGain();c.gain.value=.09;const l=e.createGain();l.gain.value=.28;const g=e.createOscillator();g.type="sine",g.frequency.value=25.5;const d=e.createGain();d.gain.value=.16,g.connect(d),d.connect(l.gain);const p=e.createGain();p.gain.value=.55;const h=e.createOscillator();h.type="sine",h.frequency.value=.32;const u=e.createGain();u.gain.value=.36,h.connect(u),u.connect(p.gain),n.connect(i),i.connect(l),r.connect(c),c.connect(l),l.connect(p),p.connect(t),n.start(),r.start(),g.start(),h.start();const v=this._loopNoise("pink",.96),f=e.createBiquadFilter();f.type="lowpass",f.frequency.value=780;const o=e.createGain();return o.gain.value=.09,v.connect(f),f.connect(o),o.connect(t),v.start(),a.push(n,i,r,c,l,g,d,p,h,u,v,f,o),()=>this._disposeNodes(a)}_synthDeepPinkSleep(t){const e=this.ctx,a=[],n=this._loopNoise("pink",.9),i=e.createBiquadFilter();i.type="lowpass",i.frequency.value=420,i.Q.value=.5;const r=e.createGain();r.gain.value=.28;const c=this._loopNoise("brown",.78),l=e.createBiquadFilter();l.type="lowpass",l.frequency.value=145;const g=e.createGain();g.gain.value=.34;const d=e.createGain();d.gain.value=.86;const p=e.createOscillator();p.type="sine",p.frequency.value=.065;const h=e.createGain();return h.gain.value=.11,p.connect(h),h.connect(d.gain),n.connect(i),i.connect(r),r.connect(d),c.connect(l),l.connect(g),g.connect(d),d.connect(t),n.start(),c.start(),p.start(),a.push(n,i,r,c,l,g,d,p,h),()=>this._disposeNodes(a)}_synthDistantThunder(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",.96),c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=1100;const l=e.createBiquadFilter();l.type="highpass",l.frequency.value=180;const g=e.createGain();g.gain.value=.28,r.connect(l),l.connect(c),c.connect(g),g.connect(t),r.start(),a.push(r,l,c,g);const d=()=>{if(!n||!this.ctx)return;const p=e.currentTime,h=4.2+Math.random()*2.8,u=this._createPanner((Math.random()*2-1)*.55),v=u||t;u&&u.connect(t);const f=e.createBufferSource();f.buffer=this.noiseBuffers.brown;const o=e.createBiquadFilter();o.type="lowpass",o.frequency.setValueAtTime(160,p),o.frequency.exponentialRampToValueAtTime(62,p+h),o.Q.value=1.2;const m=e.createGain(),y=.28+Math.random()*.18;m.gain.setValueAtTime(1e-4,p),m.gain.linearRampToValueAtTime(y,p+.55),m.gain.linearRampToValueAtTime(y*.65,p+1.4),m.gain.exponentialRampToValueAtTime(1e-4,p+h),f.connect(o),o.connect(m),m.connect(v),f.start(p,Math.random()*1.5,h+.1),i=window.setTimeout(d,8500+Math.random()*11e3)};return i=window.setTimeout(d,2200),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthNightCrickets(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",.92),c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=480;const l=e.createGain();l.gain.value=.14,r.connect(c),c.connect(l),l.connect(t),r.start(),a.push(r,c,l);const g=()=>{if(!n||!this.ctx)return;const d=e.currentTime,p=this._createPanner((Math.random()*2-1)*.72),h=p||t;p&&p.connect(t);const u=3850+Math.random()*480,v=3+Math.floor(Math.random()*2);for(let f=0;f<v;f++){const o=d+f*.068,m=e.createOscillator(),y=e.createGain();m.type="sine",m.frequency.setValueAtTime(u,o),y.gain.setValueAtTime(1e-4,o),y.gain.linearRampToValueAtTime(.018,o+.01),y.gain.exponentialRampToValueAtTime(1e-4,o+.052),m.connect(y),y.connect(h),m.start(o),m.stop(o+.06)}i=window.setTimeout(g,650+Math.random()*1450)};return i=window.setTimeout(g,400),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthMountainStream(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",1.06),c=e.createBiquadFilter();c.type="bandpass",c.frequency.value=920,c.Q.value=.58;const l=e.createGain();l.gain.value=.28;const g=e.createOscillator();g.frequency.value=.24;const d=e.createGain();d.gain.value=210,g.connect(d),d.connect(c.frequency),r.connect(c),c.connect(l),l.connect(t),r.start(),g.start(),a.push(r,c,l,g,d);const p=this._loopNoise("brown",.9),h=e.createBiquadFilter();h.type="lowpass",h.frequency.value=260;const u=e.createGain();u.gain.value=.22,p.connect(h),h.connect(u),u.connect(t),p.start(),a.push(p,h,u);const v=()=>{if(!n||!this.ctx)return;const f=e.currentTime,o=e.createOscillator(),m=e.createGain(),y=this._createPanner((Math.random()*2-1)*.65),w=580+Math.random()*680;o.type="sine",o.frequency.setValueAtTime(w,f),o.frequency.exponentialRampToValueAtTime(w*1.42,f+.045),m.gain.setValueAtTime(1e-4,f),m.gain.linearRampToValueAtTime(.022+Math.random()*.025,f+.008),m.gain.exponentialRampToValueAtTime(1e-4,f+.06),o.connect(m),y?(m.connect(y),y.connect(t)):m.connect(t),o.start(f),o.stop(f+.07),i=window.setTimeout(v,140+Math.random()*380)};return v(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthSleeperTrain(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("brown",.76),c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=145;const l=e.createGain();l.gain.value=.44,r.connect(c),c.connect(l),l.connect(t),r.start(),a.push(r,c,l);const g=this._loopNoise("pink",.9),d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=340;const p=e.createGain();p.gain.value=.14,g.connect(d),d.connect(p),p.connect(t),g.start(),a.push(g,d,p);const h=(v,f)=>{if(!n||!this.ctx)return;const o=e.currentTime+v,m=e.createOscillator(),y=e.createGain(),w=e.createBiquadFilter();w.type="lowpass",w.frequency.value=210,m.type="triangle",m.frequency.setValueAtTime(110*f,o),m.frequency.exponentialRampToValueAtTime(44*f,o+.085),y.gain.setValueAtTime(1e-4,o),y.gain.linearRampToValueAtTime(.11,o+.008),y.gain.exponentialRampToValueAtTime(1e-4,o+.1),m.connect(w),w.connect(y),y.connect(t),m.start(o),m.stop(o+.12)},u=()=>{n&&(h(0,1),h(.22,.9),h(.72,.95),h(.94,.86),i=window.setTimeout(u,2150+Math.random()*180))};return u(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthSingingBowl(t){const e=this.ctx,a=[];let n=!0,i=null;const r=this._loopNoise("pink",.88),c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=260;const l=e.createGain();l.gain.value=.08,r.connect(c),c.connect(l),l.connect(t),r.start(),a.push(r,c,l);const g=[174.61,196,220,261.63],d=()=>{if(!n||!this.ctx)return;const p=e.currentTime,h=g[Math.floor(Math.random()*g.length)];[{freq:h,gain:.07,dur:7.5},{freq:h*1.004,gain:.05,dur:7.2},{freq:h*2.756,gain:.02,dur:4.8}].forEach(v=>{const f=e.createOscillator(),o=e.createGain();f.type="sine",f.frequency.setValueAtTime(v.freq,p),o.gain.setValueAtTime(1e-4,p),o.gain.linearRampToValueAtTime(v.gain,p+.55),o.gain.exponentialRampToValueAtTime(1e-4,p+v.dur),f.connect(o),o.connect(t),f.start(p),f.stop(p+v.dur+.1)}),i=window.setTimeout(d,6400+Math.random()*4200)};return d(),()=>{n=!1,i&&window.clearTimeout(i),this._disposeNodes(a)}}_disposeNodes(t){for(const e of t){try{"stop"in e&&typeof e.stop=="function"&&e.stop()}catch{}try{e.disconnect()}catch{}}}}const le={all:{label:"全部声景",color:"var(--accent)"},nature:{label:"自然天气",color:"#0F766E"},city:{label:"城市烟火",color:"#EA580C"},indoor:{label:"室内静谧",color:"#2563EB"},custom:{label:"我的收录",color:"#7C3AED"}},he={"balcony-rain":'<path d="M4.5 9.5a3.5 3.5 0 0 1 6.7-1.2A2.8 2.8 0 1 1 13 13.5H5.5a2.5 2.5 0 0 1-1-4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.5 15.2l-1 1.8M10 15.2l-1 1.8M13.2 15.2l-1 1.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"breakfast-steam":'<path d="M4 9.5h8.5v3.2a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 12.7V9.5Z" stroke="currentColor" stroke-width="1.45"/><path d="M12.5 10.5h1.5a1.5 1.5 0 0 1 0 3h-1.5" stroke="currentColor" stroke-width="1.45"/><path d="M6.8 6.8c0-1 .8-1.4.8-2.4M10 6.8c0-1 .8-1.4.8-2.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',"late-subway":'<rect x="4.5" y="3.5" width="9" height="10" rx="2" stroke="currentColor" stroke-width="1.45"/><path d="M4.5 8.5h9M7 11.2h.1M11 11.2h.1M6.5 13.5L5 16M11.5 13.5L13 16" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"afternoon-fan":'<circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="M9 3.6c1.5 1.2 1.8 3 0 5.4M14.2 9c-1.2 1.5-3 1.8-5.2 0M9 14.4c-1.5-1.2-1.8-3 0-5.4M3.8 9c1.2-1.5 3-1.8 5.2 0" stroke="currentColor" stroke-width="1.2"/>',"winter-hearth":'<path d="M9.4 3.2c.5 2.4-2.2 3.6-2.2 6.2 0 1.4 1 2.4 2.2 2.4s2.2-1 2.2-2.4c0-.8-.3-1.5-.8-2.1 1.8 1 2.8 2.6 2.8 4.4A4.6 4.6 0 0 1 9 16.3a4.6 4.6 0 0 1-4.6-4.6c0-3.2 2.6-5.2 5-8.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',"library-clock":'<circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.45"/><path d="M9 5.8V9l2.4 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',"dusk-river":'<path d="M2.8 7.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3M2.8 11.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"midnight-konbini":'<path d="M3.5 7.2h11v7.3h-11V7.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M3 7.2l1.2-3h9.6l1.2 3M7.2 14.5v-4.2h3.6v4.2" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',"forest-breeze":'<path d="M9 3L4.5 10.5h9L9 3Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5L5.2 13.5h7.6L9 7.5ZM9 13.5V16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',"vinyl-study":'<circle cx="9" cy="9" r="6.2" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="9" r="2.2" stroke="currentColor" stroke-width="1.3"/><circle cx="9" cy="9" r="0.6" fill="currentColor"/>',"temple-chime":'<path d="M9 2.5v2.2M5.2 10.5C5.2 7.2 6.8 5 9 5s3.8 2.2 3.8 5.5H5.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 10.5v3.8M7.5 14.3h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',"night-cat-purr":'<path d="M4.5 7.5L5.8 3.8l2.5 2.2h1.4l2.5-2.2 1.3 3.7a4.6 4.6 0 1 1-9 0Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><circle cx="7.4" cy="9.4" r="0.7" fill="currentColor"/><circle cx="10.6" cy="9.4" r="0.7" fill="currentColor"/>',"deep-pink-sleep":'<path d="M12.8 10.8A4.8 4.8 0 0 1 7.2 5.2a5.2 5.2 0 1 0 5.6 5.6Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M12.5 4.2v1.8M11.6 5.1h1.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',"distant-thunder":'<path d="M4.5 9.2a3.3 3.3 0 0 1 6.4-1A2.6 2.6 0 1 1 12.6 13H5.5a2.3 2.3 0 0 1-1-3.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.6 10.6L8 13.5h1.9l-1.1 2.7" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',"night-crickets":'<ellipse cx="9" cy="10" rx="2.6" ry="3.8" stroke="currentColor" stroke-width="1.35"/><path d="M7.6 6.8L5.8 4.2M10.4 6.8l1.8-2.6M6.4 9.5L4 8.5M11.6 9.5l2.4-1M6.6 12L4.2 13.8M11.4 12l2.4 1.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',"mountain-stream":'<path d="M3 6.5c2 0 2.2 2 4.2 2s2.2-2 4.2-2 2.2 1.8 3.6 1.8M3 10.8c2 0 2.2 2 4.2 2s2.2-2 4.2-2 2.2 1.8 3.6 1.8M5 14.5h8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',"sleeper-train":'<rect x="3.5" y="4.5" width="11" height="8.2" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 9h11M6.2 6.8h2M9.8 6.8h2M5.5 14.8l1.2-2.1M12.5 14.8l-1.2-2.1M3.8 14.8h10.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',"singing-bowl":'<path d="M3.6 8.2h10.8c0 3.6-2.2 6.2-5.4 6.2S3.6 11.8 3.6 8.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.4 15.6h5.2M11.5 5.6l3-2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',custom:'<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.45"/><circle cx="9" cy="9" r="1.8" fill="currentColor"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>'},ie=[{id:"balcony-rain",name:"阳台雨打铁皮",shortName:"阳台雨声",category:"nature",location:"梧桐老巷 · 四楼东晒台",timeOfDay:"21:40",weather:"微雨傍晚",story:"雨点落上防盗网顶的镀锌铁皮，密密匝匝又带着金属的温柔回响，让人只想倒一杯热茶留在屋檐下。",mapX:152,mapY:162,defaultVolume:.66,defaultPan:-.25,isCustom:!1},{id:"breakfast-steam",name:"早餐店蒸汽与杯盏",shortName:"早餐蒸汽",category:"city",location:"早市路口 · 阿婆豆浆铺",timeOfDay:"06:35",weather:"清晨薄雾",story:"竹笼屉掀起一团温热白雾，热豆浆冲进青花瓷碗，汤匙轻碰碗沿，是一整座旧城刚刚醒来的声音。",mapX:192,mapY:294,defaultVolume:.58,defaultPan:-.15,isCustom:!1},{id:"late-subway",name:"深夜末班地铁过弯",shortName:"末班地铁",category:"city",location:"一号线 · 高架弯道",timeOfDay:"23:48",weather:"深夜微风",story:"空荡的车厢轻轻摇晃，铁轨接缝传来稳稳的“咔哒、咔哒”，窗外掠过稀疏的路灯，心里反而踏实下来。",mapX:468,mapY:74,defaultVolume:.6,defaultPan:0,isCustom:!1},{id:"afternoon-fan",name:"午后老式风扇与蝉鸣",shortName:"老风扇蝉鸣",category:"indoor",location:"槐荫小园 · 老树屋檐",timeOfDay:"14:20",weather:"晴朗午后",story:"墨绿色摇头电扇慢悠悠地送来一阵又一阵风，窗外高枝上的蝉鸣隔着纱窗变得很轻，时光像被拉长了半拍。",mapX:446,mapY:256,defaultVolume:.56,defaultPan:.1,isCustom:!1},{id:"winter-hearth",name:"冬夜炉火噼啪",shortName:"冬夜炉火",category:"indoor",location:"青砖旧院 · 西厢暖炉",timeOfDay:"22:15",weather:"寒夜室内",story:"干透的松木在炉膛里偶尔爆出清脆的一星噼啪，火光贴着青砖墙晃动，把窗外的冷风隔在门外。",mapX:814,mapY:184,defaultVolume:.55,defaultPan:.3,isCustom:!1},{id:"library-clock",name:"图书馆翻书与旧钟",shortName:"旧馆钟摆",category:"indoor",location:"南岸旧书馆 · 二楼阅览室",timeOfDay:"16:05",weather:"静谧室内",story:"斜阳落在长木桌上，墙角老座钟以每秒一次的沉稳木质滴答守着安静，偶尔有人轻轻翻过一页纸。",mapX:654,mapY:188,defaultVolume:.52,defaultPan:.2,isCustom:!1},{id:"dusk-river",name:"黄昏江边微浪",shortName:"黄昏江浪",category:"nature",location:"清溪江岸 · 石阶渡口",timeOfDay:"18:30",weather:"市井黄昏",story:"晚霞沉入江面，微浪一排排漫过潮湿的石阶又退去，风里带着淡淡的水汽与远岸归船的余波。",mapX:266,mapY:448,defaultVolume:.58,defaultPan:-.2,isCustom:!1},{id:"midnight-konbini",name:"凌晨便利店微鸣",shortName:"凌晨便利店",category:"city",location:"十字街角 · 24H 便利店",timeOfDay:"02:15",weather:"凌晨微凉",story:"冰柜压缩机发出低沉温暖的嗡鸣，关东煮冒着细微热气，自动门偶尔轻响一声柔和风铃，迎进一位夜归人。",mapX:744,mapY:360,defaultVolume:.54,defaultPan:.25,isCustom:!1},{id:"forest-breeze",name:"槐荫林间晨风鸟鸣",shortName:"林间晨风",category:"nature",location:"槐荫小园 · 东侧林荫道",timeOfDay:"07:15",weather:"清晨微风",story:"晨风穿过浓密槐树冠沙沙作响，高枝上偶尔传来两声清亮柔和的画眉远鸣，像把整片森林搬进书桌旁。",mapX:522,mapY:312,defaultVolume:.54,defaultPan:-.1,isCustom:!1},{id:"vinyl-study",name:"旧书店黑胶底噪与雨窗",shortName:"黑胶底噪",category:"indoor",location:"旧书馆地下 · 唱片试听角",timeOfDay:"20:10",weather:"微雨室内",story:"唱针轻落黑胶沟槽，柔和的模拟炒豆声与温暖低频底噪交织，让人一秒沉入深度阅读与写作的心流。",mapX:604,mapY:404,defaultVolume:.5,defaultPan:0,isCustom:!1},{id:"temple-chime",name:"古寺檐下铜铃与远风",shortName:"檐下铜铃",category:"nature",location:"北巷古刹 · 银杏飞檐",timeOfDay:"08:20",weather:"晴朗微风",story:"晨风拂过老飞檐，青铜风铃发出清越绵长的泛音，余韵在静谧院落里缓缓散开，心也跟着沉静下来。",mapX:368,mapY:158,defaultVolume:.52,defaultPan:-.18,isCustom:!1},{id:"night-cat-purr",name:"窗台橘猫呼噜与轻雨",shortName:"橘猫呼噜",category:"indoor",location:"老巷阁楼 · 暖灯飘窗",timeOfDay:"23:05",weather:"暖灯室内",story:"蜷在毛毯上的大橘发出均匀温热的低频呼噜声，一呼一吸像一只微型白噪音发动机，把焦虑悄悄抚平。",mapX:254,mapY:196,defaultVolume:.62,defaultPan:.12,isCustom:!1},{id:"deep-pink-sleep",name:"深夜柔雾粉噪（助眠底噪）",shortName:"柔雾粉噪",category:"indoor",location:"梧桐老巷 · 阁楼卧室",timeOfDay:"00:30",weather:"静谧深夜",story:"滤去所有刺耳高频的丝绒般低频粉红噪与棕噪，随极慢的呼吸节律微微起伏，像盖上一床温软厚被。",mapX:98,mapY:224,defaultVolume:.58,defaultPan:0,isCustom:!1},{id:"distant-thunder",name:"远雷闷响与深宵雨幕",shortName:"远雷深雨",category:"nature",location:"梧桐南坡 · 廊檐听雨",timeOfDay:"01:15",weather:"夜雨远雷",story:"绵密的夜雨落在窗外瓦片上，极远处的云层偶尔滚过一声低沉闷雷，反倒衬得屋里格外安稳好眠。",mapX:92,mapY:364,defaultVolume:.62,defaultPan:-.15,isCustom:!1},{id:"night-crickets",name:"仲夏竹院虫鸣与晚风",shortName:"竹院虫鸣",category:"nature",location:"槐荫小园 · 东隅竹亭",timeOfDay:"22:45",weather:"夏夜微凉",story:"晚风吹过青竹林，草丛里的蟋蟀此起彼伏地轻声吟唱，是记忆里外婆家凉席上最让人犯困的夏夜。",mapX:432,mapY:344,defaultVolume:.52,defaultPan:.14,isCustom:!1},{id:"mountain-stream",name:"溪谷潺潺流水",shortName:"溪谷流水",category:"nature",location:"清溪江岸 · 卵石浅滩",timeOfDay:"17:50",weather:"山间清风",story:"清凉溪水漫过圆润卵石，细碎的水花与低沉的水流交织成绵延不断的自然白噪音，洗去一整天疲惫。",mapX:504,mapY:472,defaultVolume:.56,defaultPan:-.1,isCustom:!1},{id:"sleeper-train",name:"绿皮卧铺夜行车厢",shortName:"夜行卧铺",category:"city",location:"一号线东段 · 夜行铁道",timeOfDay:"01:40",weather:"深夜远行",story:"熄灯后的软卧车厢轻轻摇晃，铁轨传来比地铁更舒缓低沉的“哐当、哐当”，伴着微弱风声一夜好梦。",mapX:774,mapY:88,defaultVolume:.6,defaultPan:0,isCustom:!1},{id:"singing-bowl",name:"颂钵泛音与冥想呼吸",shortName:"颂钵冥想",category:"indoor",location:"青砖旧院 · 静室茶席",timeOfDay:"22:55",weather:"安神夜色",story:"木槌轻叩手工铜钵，温暖绵长的低频泛音在静室里缓缓荡漾，让紧绷的思绪慢慢松弛、沉入睡眠。",mapX:858,mapY:292,defaultVolume:.52,defaultPan:.08,isCustom:!1}],F=[{id:"deep-sleep-thunder",name:"雷雨深睡舱",tag:"助眠小憩",desc:"远雷深雨 · 柔雾粉噪 · 冬夜炉火",mix:{"distant-thunder":.66,"deep-pink-sleep":.48,"winter-hearth":.24},pans:{"distant-thunder":-.2,"deep-pink-sleep":0,"winter-hearth":.28}},{id:"sleeper-night-trip",name:"夜行卧铺入梦",tag:"助眠小憩",desc:"夜行卧铺 · 阳台雨声 · 柔雾粉噪",mix:{"sleeper-train":.64,"balcony-rain":.42,"deep-pink-sleep":.34},pans:{"sleeper-train":0,"balcony-rain":-.3,"deep-pink-sleep":.15}},{id:"cozy-cat-sleep",name:"暖被窝轻眠",tag:"助眠小憩",desc:"橘猫呼噜 · 柔雾粉噪 · 远雷深雨",mix:{"night-cat-purr":.64,"deep-pink-sleep":.46,"distant-thunder":.34},pans:{"night-cat-purr":.18,"deep-pink-sleep":0,"distant-thunder":-.3}},{id:"bowl-meditation-sleep",name:"颂钵冥想助眠",tag:"助眠小憩",desc:"颂钵冥想 · 柔雾粉噪 · 檐下铜铃",mix:{"singing-bowl":.58,"deep-pink-sleep":.44,"temple-chime":.24},pans:{"singing-bowl":0,"deep-pink-sleep":0,"temple-chime":-.25}},{id:"summer-night-courtyard",name:"夏夜竹院虫鸣",tag:"助眠小憩",desc:"竹院虫鸣 · 溪谷流水 · 老风扇蝉鸣",mix:{"night-crickets":.58,"mountain-stream":.46,"afternoon-fan":.24},pans:{"night-crickets":.25,"mountain-stream":-.25,"afternoon-fan":.1}},{id:"cat-nap-rain",name:"猫窝冬眠",tag:"助眠小憩",desc:"橘猫呼噜 · 阳台雨声 · 冬夜炉火",mix:{"night-cat-purr":.66,"balcony-rain":.46,"winter-hearth":.34},pans:{"night-cat-purr":.15,"balcony-rain":-.35,"winter-hearth":.25}},{id:"afternoon-drift",name:"午后发呆",tag:"助眠小憩",desc:"老风扇蝉鸣 · 黄昏江浪 · 翻书旧钟",mix:{"afternoon-fan":.56,"dusk-river":.52,"library-clock":.3}},{id:"rainy-writing",name:"雨夜写稿",tag:"深度专注",desc:"阳台雨声 · 旧馆钟摆 · 微弱炉火",mix:{"balcony-rain":.68,"library-clock":.44,"winter-hearth":.28},pans:{"balcony-rain":-.35,"library-clock":.3,"winter-hearth":.15}},{id:"vinyl-deep-work",name:"黑胶自习室",tag:"深度专注",desc:"黑胶底噪 · 旧馆钟摆 · 屋檐细雨",mix:{"vinyl-study":.62,"library-clock":.42,"balcony-rain":.32},pans:{"vinyl-study":0,"library-clock":.35,"balcony-rain":-.4}},{id:"stream-reading",name:"溪畔静心阅读",tag:"深度专注",desc:"溪谷流水 · 旧馆钟摆 · 林间晨风",mix:{"mountain-stream":.58,"library-clock":.42,"forest-breeze":.32},pans:{"mountain-stream":-.28,"library-clock":.3,"forest-breeze":.12}},{id:"night-train-coding",name:"深夜铁道心流",tag:"深度专注",desc:"夜行卧铺 · 黑胶底噪 · 远雷深雨",mix:{"sleeper-train":.56,"vinyl-study":.48,"distant-thunder":.3},pans:{"sleeper-train":0,"vinyl-study":.22,"distant-thunder":-.32}},{id:"temple-zen",name:"古寺禅茶",tag:"自然放空",desc:"檐下铜铃 · 林间晨风 · 清溪江浪",mix:{"temple-chime":.56,"forest-breeze":.52,"dusk-river":.3},pans:{"temple-chime":-.25,"forest-breeze":.25,"dusk-river":0}},{id:"bamboo-temple-rain",name:"听雨竹林禅意",tag:"自然放空",desc:"远雷深雨 · 竹院虫鸣 · 颂钵冥想 · 溪谷流水",mix:{"distant-thunder":.54,"night-crickets":.42,"singing-bowl":.34,"mountain-stream":.32},pans:{"distant-thunder":-.25,"night-crickets":.3,"singing-bowl":0,"mountain-stream":-.15}},{id:"forest-breath",name:"森林深呼吸",tag:"自然放空",desc:"林间晨风 · 黄昏江浪 · 溪谷流水",mix:{"forest-breeze":.64,"dusk-river":.44,"mountain-stream":.36}},{id:"sunday-morning",name:"周日赖床",tag:"独处疗愈",desc:"早市蒸汽 · 林间晨风 · 屋檐细雨",mix:{"breakfast-steam":.56,"forest-breeze":.42,"balcony-rain":.24}},{id:"midnight-commute",name:"深夜赶路",tag:"独处疗愈",desc:"末班地铁 · 24H便利店 · 夜江微浪",mix:{"late-subway":.62,"midnight-konbini":.48,"dusk-river":.22}}];function pe(s,t){const e=31.236+(560-t)/560*.018,a=121.472+s/960*.026,n=i=>{const r=Math.floor(i),c=(i-r)*60,l=Math.floor(c),g=Math.floor((c-l)*60);return`${r}°${String(l).padStart(2,"0")}′${String(g).padStart(2,"0")}″`};return`${n(e)}N · ${n(a)}E`}function A(s,t="info"){const e=document.getElementById("toast-container");if(!e)return;const a=document.createElement("div");a.className=`toast toast-${t}`,a.textContent=s,e.appendChild(a),window.setTimeout(()=>{a.classList.add("is-leaving"),window.setTimeout(()=>a.remove(),220)},2600)}const Ie="LivingSoundscapeAudioDB",Oe=1,ee="audio_blobs";function ke(){return new Promise((s,t)=>{if(!("indexedDB"in window)){t(new Error("当前浏览器不支持 IndexedDB"));return}const e=indexedDB.open(Ie,Oe);e.onupgradeneeded=()=>{const a=e.result;a.objectStoreNames.contains(ee)||a.createObjectStore(ee,{keyPath:"id"})},e.onsuccess=()=>s(e.result),e.onerror=()=>t(e.error)})}async function je(s,t){const e=await ke();await new Promise((a,n)=>{const i=e.transaction(ee,"readwrite");i.objectStore(ee).put({id:s,blob:t,savedAt:Date.now()}),i.oncomplete=()=>a(),i.onerror=()=>n(i.error)})}async function ze(s){try{const t=await ke();return await new Promise((e,a)=>{const i=t.transaction(ee,"readonly").objectStore(ee).get(s);i.onsuccess=()=>{const r=i.result;e(r?.blob??null)},i.onerror=()=>a(i.error)})}catch{return null}}async function He(s){try{const t=await ke();await new Promise((e,a)=>{const n=t.transaction(ee,"readwrite");n.objectStore(ee).delete(s),n.oncomplete=()=>e(),n.onerror=()=>a(n.error)})}catch{}}const Le="living_soundscape_v2",We="living_soundscape_recipes_v1";function ge(){return new Date().toISOString().slice(0,10)}class Ue{engine=new De;theme="light";masterVolume=.8;warmth=0;reverb=.18;focusDate=ge();focusMinutesToday=0;isMuted=!1;vizMode="wave";customTracks=[];savedRecipes=[];lastMix=null;trackStates=new Map;soloTrackId=null;activePresetId=null;selectedMapTrackId=null;timer={mode:"focus",totalSeconds:0,remainingSeconds:0,running:!1,fading:!1};timerInterval=null;timerElapsedSec=0;listeners=new Set;constructor(){this._hydratePersisted(),this._initTrackStates()}subscribe(t){return this.listeners.add(t),()=>this.listeners.delete(t)}emit(){this._syncMediaSession(),this.listeners.forEach(t=>t())}getAllTracks(){return[...ie,...this.customTracks]}getTrackById(t){return this.getAllTracks().find(e=>e.id===t)}getTrackState(t){const e=this.trackStates.get(t);if(e)return e;const a=this.getTrackById(t),n={active:!1,volume:a?.defaultVolume??.6,pan:a?.defaultPan??0};return this.trackStates.set(t,n),n}getActiveTracks(){return this.getAllTracks().filter(t=>this.getTrackState(t.id).active)}async initAsync(){this.applyTheme(this.theme,!1),this.engine.setMasterVolume(this.masterVolume),this.engine.setWarmth(this.warmth),this.engine.setReverb(this.reverb),this._initMediaSessionHandlers();for(const t of this.customTracks){const e=await ze(t.id);e&&this.engine.registerCustomAudio(t.id,e)}this.emit()}applyTheme(t,e=!0){this.theme=t,document.documentElement.dataset.theme=t,this._persist(),e&&A(t==="dark"?"已切换至夜幕声场室暗色模式":"已切换至晨雾声学馆亮色模式"),this.emit()}setVizMode(t){this.vizMode=t,this.emit()}async toggleTrack(t){const e=this.getTrackState(t),a=!e.active;a&&this.soloTrackId&&this.soloTrackId!==t&&(this.soloTrackId=null),await this.setTrackVolume(t,a?Math.max(.25,e.volume):e.volume,a)}async setTrackVolume(t,e,a){const n=this.getTrackState(t),i=Math.max(0,Math.min(1,e)),r=a!==void 0?a:i>.01;n.volume=i>.01?i:n.volume,n.active=r,this.activePresetId=null;try{await this.engine.setTrackState(t,r,n.volume,n.pan),this._captureLastMix()}catch(c){n.active=!1,A(c instanceof Error?c.message:"音频启动失败，请重试","error")}this.emit()}setTrackPan(t,e){const a=this.getTrackState(t);a.pan=Math.max(-1,Math.min(1,e)),this.engine.setTrackPan(t,a.pan),this.emit()}async toggleSolo(t){if(this.soloTrackId===t){this.soloTrackId=null;for(const e of this.getAllTracks()){const a=this.getTrackState(e.id);await this.engine.setTrackState(e.id,a.active,a.volume,a.pan)}A("已退出独奏模式")}else{this.soloTrackId=t;const e=this.getTrackState(t);e.active=!0;for(const n of this.getAllTracks()){const i=this.getTrackState(n.id),r=n.id===t;await this.engine.setTrackState(n.id,r,i.volume,i.pan)}const a=this.getTrackById(t);A(`正在独奏试听：${a?.name??t}`)}this.emit()}setMasterVolume(t){this.masterVolume=Math.max(0,Math.min(1,t)),this.engine.setMasterVolume(this.masterVolume),this._persist(),this.emit()}setWarmth(t){this.warmth=Math.max(0,Math.min(1,t)),this.engine.setWarmth(this.warmth),this._persist(),this.emit()}setReverb(t){this.reverb=Math.max(0,Math.min(1,t)),this.engine.setReverb(this.reverb),this._persist(),this.emit()}async applyRandomInspirationMix(){const t=ie.filter(d=>d.category==="nature"),e=ie.filter(d=>d.category==="indoor"),a=ie.filter(d=>d.category==="city"),n=d=>d[Math.floor(Math.random()*d.length)],i=[n(t),n(e),n(a)],r=[.62,.48,.34],c=[-.32,.28,0],l={},g={};i.forEach((d,p)=>{l[d.id]=r[p],g[d.id]=c[p]}),await this.applyRecipe({id:`random-${Date.now()}`,name:"随机灵感声景",tag:"灵感混音",desc:i.map(d=>d.shortName).join(" · "),mix:l,pans:g}),this.activePresetId=null,this.selectedMapTrackId=i[0].id,this.emit(),A(`🎲 随机灵感已启声：${i.map(d=>d.shortName).join(" + ")}`,"success")}async toggleMuteOrStartDefault(){if(this.getActiveTracks().length===0){if(this.lastMix&&Object.keys(this.lastMix.mix).length>0){const t={};for(const[e,a]of Object.entries(this.lastMix.mix))this.getTrackById(e)&&(t[e]=a);if(Object.keys(t).length>0){await this.applyRecipe({id:"last-mix-restore",name:this.lastMix.label||"上次混音",tag:"上次记忆",desc:"",mix:t,pans:this.lastMix.pans}),this.activePresetId=null,A(`已恢复上次声景「${this.lastMix.label||"上次混音"}」`,"success"),this.emit();return}}await this.applyRecipe(F[0]),A(`已一键启动默认声景「${F[0].name}」`,"success");return}this.isMuted=!this.isMuted,this.engine.setMuted(this.isMuted),A(this.isMuted?"主输出已静音":"已恢复声景输出"),this.emit()}clearAllTracks(){this.soloTrackId=null,this.activePresetId=null,this.engine.stopAll(),this.trackStates.forEach(t=>{t.active=!1}),this.emit()}async applyRecipe(t){this.soloTrackId=null,this.isMuted=!1,this.engine.setMuted(!1);const e=new Set(Object.keys(t.mix));for(const a of this.getAllTracks()){const n=this.getTrackState(a.id);e.has(a.id)?(n.active=!0,n.volume=t.mix[a.id],t.pans&&typeof t.pans[a.id]=="number"&&(n.pan=t.pans[a.id]),await this.engine.setTrackState(a.id,!0,n.volume,n.pan)):n.active&&(n.active=!1,this.engine.stopTrack(a.id))}this.activePresetId=t.id,this._captureLastMix(t.name),this.emit()}saveCurrentMixAsRecipe(t,e="个人配方"){const a=this.getActiveTracks();if(a.length===0)return A("请先开启至少 1 条声轨再保存配方","error"),null;const n={},i={};a.forEach(c=>{const l=this.getTrackState(c.id);n[c.id]=Math.round(l.volume*100)/100,i[c.id]=Math.round(l.pan*100)/100});const r={id:`user-recipe-${Date.now()}`,name:t.trim(),tag:e.trim()||"个人配方",desc:a.map(c=>c.shortName).slice(0,4).join(" · "),isCustom:!0,mix:n,pans:i};return this.savedRecipes.unshift(r),this.activePresetId=r.id,this._persist(),this.emit(),A(`已保存专属配方「${r.name}」`,"success"),r}deleteSavedRecipe(t){this.savedRecipes=this.savedRecipes.filter(e=>e.id!==t),this.activePresetId===t&&(this.activePresetId=null),this._persist(),this.emit(),A("已删除该专属配方")}async addCustomTrack(t,e){const a=`custom-${Date.now()}`,n={...t,id:a,category:"custom",defaultVolume:.72,defaultPan:0,isCustom:!0,createdAt:new Date().toISOString(),mimeType:e.type||"audio/webm"};await je(a,e),this.engine.registerCustomAudio(a,e),this.customTracks.unshift(n),this.trackStates.set(a,{active:!0,volume:.72,pan:0}),this._persist();try{await this.engine.setTrackState(a,!0,.72,0)}catch{A("录音已保存至地图，点击地标即可尝试播放")}return this.selectedMapTrackId=a,this.emit(),n}async removeCustomTrack(t){this.engine.removeCustomTrack(t),this.customTracks=this.customTracks.filter(e=>e.id!==t),this.trackStates.delete(t),this.selectedMapTrackId===t&&(this.selectedMapTrackId=null),await He(t),this._persist(),this.emit(),A("已移除该自定义声景地标")}encodeCurrentMixParam(){return this.getActiveTracks().map(e=>`${e.id}:${Math.round(this.getTrackState(e.id).volume*100)}`).join(",")}async applyMixFromParam(t){const e=t.split(",").map(n=>n.split(":")).filter(([n,i])=>n&&!Number.isNaN(Number(i)));if(e.length===0)return!1;const a={};for(const[n,i]of e)this.getTrackById(n)&&(a[n]=Math.max(.05,Math.min(1,Number(i)/100)));return Object.keys(a).length===0?!1:(await this.applyRecipe({id:"shared-mix",name:"好友分享的声景配方",tag:"分享导入",desc:"",mix:a}),!0)}startTimer(t,e="focus"){this.cancelTimer(!1);const a=Math.max(60,Math.round(t*60));if(this.timer={mode:e,totalSeconds:a,remainingSeconds:a,running:!0,fading:!1},this.getActiveTracks().length===0){const n=e==="sleep"?F.find(i=>i.tag==="助眠小憩")||F[0]:F.find(i=>i.tag==="深度专注")||F[0];this.applyRecipe(n)}this.timerElapsedSec=0,this.timerInterval=window.setInterval(()=>{if(this.timer.running){if(this.timer.remainingSeconds=Math.max(0,this.timer.remainingSeconds-1),this.timerElapsedSec+=1,this.timerElapsedSec%60===0){const n=ge();this.focusDate!==n&&(this.focusDate=n,this.focusMinutesToday=0),this.focusMinutesToday+=1,this._persist()}this.timer.remainingSeconds===7&&!this.timer.fading&&(this.timer.fading=!0,this.engine.fadeOutAndStop(6.5,()=>{this.trackStates.forEach(n=>{n.active=!1}),this.activePresetId=null,this.timer.running=!1,this.timer.fading=!1,this.timer.remainingSeconds=0,this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),A(e==="sleep"?"助眠声景已温柔淡出，晚安 🌙":"专注计时完成，声景已柔和收尾 ✨","success"),this.emit()})),this.timer.remainingSeconds===0&&!this.timer.fading&&this.cancelTimer(!1),this.emit()}},1e3),A(`已开启 ${t} 分钟${e==="sleep"?"助眠渐隐":"番茄专注"}定时`,"success"),this.emit()}cancelTimer(t=!0){this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.timer.fading&&this.engine.cancelFadeOut(),this.timer={...this.timer,running:!1,fading:!1,remainingSeconds:0,totalSeconds:0},t&&A("已停止定时"),this.emit()}exportBackupJson(){return JSON.stringify({app:"living-soundscape-map",version:2,exportedAt:new Date().toISOString(),data:{theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,reverb:this.reverb,savedRecipes:this.savedRecipes}},null,2)}importBackupJson(t){const e=JSON.parse(t),a=e.data??e;if(!a||typeof a!="object")throw new Error("备份格式不正确");Array.isArray(a.savedRecipes)&&(this.savedRecipes=a.savedRecipes),(a.theme==="light"||a.theme==="dark")&&this.applyTheme(a.theme,!1),typeof a.masterVolume=="number"&&this.setMasterVolume(a.masterVolume),typeof a.warmth=="number"&&this.setWarmth(a.warmth),typeof a.reverb=="number"&&this.setReverb(a.reverb),this._persist(),this.emit()}_initTrackStates(){for(const t of this.getAllTracks())this.trackStates.has(t.id)||this.trackStates.set(t.id,{active:!1,volume:t.defaultVolume,pan:t.defaultPan})}_hydratePersisted(){try{const t=localStorage.getItem(Le);if(t){const a=JSON.parse(t);this.theme=a.theme==="dark"?"dark":"light",this.masterVolume=typeof a.masterVolume=="number"?a.masterVolume:.8,this.warmth=typeof a.warmth=="number"?a.warmth:0,this.reverb=typeof a.reverb=="number"?a.reverb:.18;const n=ge();a.focusDate===n&&typeof a.focusMinutesToday=="number"&&(this.focusDate=n,this.focusMinutesToday=a.focusMinutesToday),this.savedRecipes=Array.isArray(a.savedRecipes)?a.savedRecipes:[],this.customTracks=Array.isArray(a.customTracks)?a.customTracks:[],this.lastMix=a.lastMix&&typeof a.lastMix=="object"?a.lastMix:null;return}const e=localStorage.getItem(We);if(e){const a=JSON.parse(e);Array.isArray(a)&&(this.savedRecipes=a.map(n=>({...n,tag:n.tag||"个人配方",isCustom:!0})))}}catch{}}_captureLastMix(t){const e=this.getActiveTracks();if(e.length===0)return;const a={},n={};e.forEach(r=>{const c=this.getTrackState(r.id);a[r.id]=Math.round(c.volume*100)/100,n[r.id]=Math.round(c.pan*100)/100});const i=t||e.map(r=>r.shortName).slice(0,3).join(" · ");this.lastMix={mix:a,pans:n,label:i},this._persist()}_initMediaSessionHandlers(){if(!(typeof navigator>"u"||!("mediaSession"in navigator)))try{navigator.mediaSession.setActionHandler("play",()=>{(this.getActiveTracks().length===0||this.isMuted)&&this.toggleMuteOrStartDefault()}),navigator.mediaSession.setActionHandler("pause",()=>{this.getActiveTracks().length>0&&!this.isMuted&&this.toggleMuteOrStartDefault()}),navigator.mediaSession.setActionHandler("stop",()=>{this.clearAllTracks()})}catch{}}_syncMediaSession(){if(!(typeof navigator>"u"||!("mediaSession"in navigator)))try{const t=this.getActiveTracks();if(t.length===0){navigator.mediaSession.playbackState="none";return}if(navigator.mediaSession.playbackState=this.isMuted?"paused":"playing",typeof MediaMetadata<"u"){const e=[...F,...this.savedRecipes].find(a=>a.id===this.activePresetId);navigator.mediaSession.metadata=new MediaMetadata({title:e?e.name:t.map(a=>a.shortName).slice(0,3).join(" · "),artist:"角落留声机 · Living Soundscape Map",album:this.timer.running?this.timer.mode==="sleep"?"助眠渐隐声场":"番茄专注声场":"多轨环境声景"})}}catch{}}_persist(){const t={theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,reverb:this.reverb,focusDate:this.focusDate,focusMinutesToday:this.focusMinutesToday,savedRecipes:this.savedRecipes,customTracks:this.customTracks,lastMix:this.lastMix};try{localStorage.setItem(Le,JSON.stringify(t))}catch{}}}const b=new Ue;function Ye(s){const t=Math.floor(s/60),e=s%60;return`${String(t).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function Xe(s){s.innerHTML=`
    <div id="dock-mobile-vol-sheet" class="dock-mobile-vol-sheet" hidden>
      <span class="mono-tag">主音量</span>
      <input id="dock-mobile-vol-slider" class="studio-slider" type="range" min="0" max="100" value="80" aria-label="手机端主输出音量" />
      <span id="dock-mobile-vol-readout" class="mono-num">80%</span>
    </div>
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
        <button id="dock-mobile-vol-btn" class="icon-circle-btn dock-mobile-vol-btn" type="button" aria-label="调节主音量" title="调节主音量">🔊</button>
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
  `;const t=s.querySelector("#dock-play-btn"),e=s.querySelector("#dock-play-icon"),a=s.querySelector("#dock-led"),n=s.querySelector("#dock-title"),i=s.querySelector("#dock-active-pills"),r=s.querySelector("#dock-vol-slider"),c=s.querySelector("#dock-vol-readout"),l=s.querySelector("#dock-mobile-vol-btn"),g=s.querySelector("#dock-mobile-vol-sheet"),d=s.querySelector("#dock-mobile-vol-slider"),p=s.querySelector("#dock-mobile-vol-readout"),h=s.querySelector("#dock-timer-pill"),u=s.querySelector("#dock-timer-text"),v=s.querySelector("#dock-mixer-btn"),f=s.querySelector("#dock-clear-btn");t.addEventListener("click",()=>{b.toggleMuteOrStartDefault()}),r.addEventListener("input",()=>{b.setMasterVolume(Number(r.value)/100)}),d.addEventListener("input",()=>{b.setMasterVolume(Number(d.value)/100)}),l.addEventListener("click",()=>{g.hidden=!g.hidden,l.classList.toggle("is-active",!g.hidden)}),h.addEventListener("click",()=>O("focus")),v.addEventListener("click",()=>O("mixer")),f.addEventListener("click",()=>b.clearAllTracks());const o=()=>{const w=b.getActiveTracks(),k=w.length>0&&!b.isMuted;a.classList.toggle("is-live",k),t.classList.toggle("is-live",k),e.textContent=k?"❚❚":"▶",w.length===0?(n.textContent="声场待机中",i.textContent="点选地图地标、场景配方或按 Space 一键启声"):b.isMuted?(n.textContent=`已静音 · ${w.length} 轨待命`,i.textContent=w.map(S=>S.shortName).join(" · ")):(n.textContent=`正在混音 · ${w.length} 轨运行`,i.textContent=w.map(S=>S.shortName).join(" · "));const T=Math.round(b.masterVolume*100);document.activeElement!==r&&(r.value=String(T)),c.textContent=`${T}%`,document.activeElement!==d&&(d.value=String(T)),p.textContent=`${T}%`,f.disabled=w.length===0,b.timer.running?(h.hidden=!1,u.textContent=b.timer.fading?"淡出中…":Ye(b.timer.remainingSeconds)):h.hidden=!0},m=w=>{!g.hidden&&!s.contains(w.target)&&(g.hidden=!0,l.classList.remove("is-active"))};document.addEventListener("pointerdown",m),o();const y=b.subscribe(o);return()=>{y(),document.removeEventListener("pointerdown",m)}}function X(s,t,e,a,n,i){const r=Math.min(i,a/2,n/2);s.beginPath(),s.moveTo(t+r,e),s.arcTo(t+a,e,t+a,e+n,r),s.arcTo(t+a,e+n,t,e+n,r),s.arcTo(t,e+n,t,e,r),s.arcTo(t,e,t+a,e,r),s.closePath()}function be(s,t,e,a=3){const n=Array.from(String(t||"")),i=[];let r="";for(const c of n){const l=r+c;if(s.measureText(l).width>e&&r){if(i.push(r),r=c,i.length>=a)break}else r=l}return r&&i.length<a&&i.push(r),i}function Qe(s){const a=document.createElement("canvas");a.width=900,a.height=1200;const n=a.getContext("2d"),i=s.theme==="dark",r=i?{bg1:"#0B1117",bg2:"#102029",card:"#131B24",cardSub:"#1B2633",ink:"#F1F5F9",muted:"#94A3B8",accent:"#2DD4BF",accentSoft:"rgba(45, 212, 191, 0.15)",live:"#FB923C",border:"rgba(255, 255, 255, 0.1)"}:{bg1:"#E6F5F3",bg2:"#EEF4FA",card:"#FFFFFF",cardSub:"#F4F7FA",ink:"#0F172A",muted:"#64748B",accent:"#0F766E",accentSoft:"#E6F7F5",live:"#EA580C",border:"#E2E8F0"},c=n.createLinearGradient(0,0,900,1200);c.addColorStop(0,r.bg1),c.addColorStop(1,r.bg2),n.fillStyle=c,n.fillRect(0,0,900,1200),n.save(),n.shadowColor=i?"rgba(0,0,0,0.5)":"rgba(15,23,42,0.10)",n.shadowBlur=36,n.shadowOffsetY=12,X(n,44,44,812,1112,30),n.fillStyle=r.card,n.fill(),n.restore(),X(n,84,84,240,40,20),n.fillStyle=r.accent,n.fill(),n.fillStyle=i?"#062825":"#FFFFFF",n.font='700 18px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText("🎧 角落留声机 · 声景明信片",102,110),n.fillStyle=r.muted,n.font='600 18px "JetBrains Mono", monospace',n.textAlign="right",n.fillText(s.coords,816,110),n.textAlign="left",X(n,84,152,732,310,22),n.fillStyle="#0D1720",n.fill();const l=46,g=672/l,d=s.title.split("").reduce((u,v)=>u+v.charCodeAt(0),0);for(let u=0;u<l;u++){const v=Math.sin(u/l*Math.PI)*(.35+.65*Math.abs(Math.sin(u*.42+d*.07)*Math.cos(u*.19))),f=Math.max(14,v*180),o=114+u*g,m=152+(310-f)/2;n.fillStyle=u%7===0?r.live:"#2DD4BF",X(n,o,m,Math.max(4,g-6),f,4),n.fill()}X(n,106,406,178,34,17),n.fillStyle="rgba(255,255,255,0.14)",n.fill(),n.fillStyle="#E2E8F0",n.font='700 16px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText(`✦ ${s.badge}`,124,429),n.fillStyle=r.ink,n.font='800 38px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText(be(n,s.title,732,1)[0]||s.title,84,530),n.fillStyle=r.muted,n.font='600 22px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText(be(n,s.subtitle,732,1)[0]||s.subtitle,84,568),X(n,84,598,732,134,18),n.fillStyle=r.accentSoft,n.fill(),n.fillStyle=r.ink,n.font='500 22px "PingFang SC", "Noto Sans SC", sans-serif',be(n,`“${s.quote}”`,684,3).forEach((u,v)=>n.fillText(u,108,642+v*34));let h=782;return n.fillStyle=r.accent,n.font='700 22px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText("🎚️ 声场配比配方",84,h),h+=34,s.tracks.slice(0,5).forEach(u=>{X(n,84,h,732,46,12),n.fillStyle=r.cardSub,n.fill(),n.fillStyle=r.ink,n.font='700 19px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText(u.name,104,h+30);const v=330,f=380;X(n,v,h+18,f,10,5),n.fillStyle=r.border,n.fill(),X(n,v,h+18,Math.max(12,f*u.volumePct/100),10,5),n.fillStyle=r.accent,n.fill(),n.fillStyle=r.muted,n.font='700 18px "JetBrains Mono", monospace',n.textAlign="right",n.fillText(`${u.volumePct}%`,796,h+30),n.textAlign="left",h+=58}),n.strokeStyle=r.border,n.lineWidth=1.5,n.beginPath(),n.moveTo(84,1092),n.lineTo(816,1092),n.stroke(),n.fillStyle=r.muted,n.font='500 19px "PingFang SC", "Noto Sans SC", sans-serif',n.fillText("Living Soundscape Map · 纯 Web Audio 实时声景工作室",84,1132),n.fillStyle=r.accent,n.font='700 19px "JetBrains Mono", monospace',n.textAlign="right",n.fillText(new Date().toISOString().slice(0,10),816,1132),n.textAlign="left",a.toDataURL("image/png")}function xe(s){const t=Qe(s),e=document.createElement("a");e.href=t,e.download=`声景明信片-${s.title.slice(0,12)}.png`,e.click()}function j(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function ye(s){if(Math.abs(s)<.08)return"居中 C";const t=Math.round(Math.abs(s)*100);return s<0?`偏左 L${t}`:`偏右 R${t}`}function Ze(s){let t="all";s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">南岸旧城 · 角落声景地图</h2>
        <p class="page-desc">点击任意地标即可启停对应声景并查看城市记忆；点击地图空白处可标注并收录你的专属角落声音。</p>
      </div>
      <div class="page-head-actions">
        <div id="map-cat-pills" class="pill-group" role="group" aria-label="按声景类别筛选"></div>
        <button id="map-random-mix" class="btn btn-soft btn-sm" type="button">🎲 随机灵感</button>
        <button id="map-go-collect" class="btn btn-primary btn-sm" type="button">🎙️ 收录新声景</button>
      </div>
    </div>

    <div class="map-page-grid">
      <!-- 左侧：互动矢量社区地图 -->
      <div class="surface-card map-card">
        <div class="map-card-bar">
          <span class="mono-tag">ARCHIVE MAP · ${ie.length} 内置地标</span>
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

        <div id="map-quick-strip" class="map-quick-strip" aria-label="快捷地标选择"></div>
      </div>

      <!-- 右侧：地标声景故事与空间调节面板 -->
      <aside id="map-inspector" class="surface-card inspector-card" aria-label="声景故事详情"></aside>
    </div>
  `;const e=s.querySelector("#city-map-svg"),a=s.querySelector("#map-pins-layer"),n=s.querySelector("#map-quick-strip"),i=s.querySelector("#map-coords-readout"),r=s.querySelector("#map-cat-pills"),c=s.querySelector("#map-inspector");s.querySelector("#map-go-collect").addEventListener("click",()=>{O("collect")}),s.querySelector("#map-random-mix").addEventListener("click",()=>{b.applyRandomInspirationMix()});const l=()=>{const f=b.getAllTracks();return t==="all"?f:f.filter(o=>o.category===t)},g=()=>{const f=["all","nature","city","indoor","custom"];r.innerHTML=f.map(o=>{const m=o==="all"?b.getAllTracks().length:b.getAllTracks().filter(y=>y.category===o).length;return`
          <button
            class="filter-pill ${t===o?"is-active":""}"
            data-map-cat="${o}"
            type="button"
          >${le[o].label} (${m})</button>
        `}).join("")},d=()=>{const f=l();a.innerHTML=f.map(o=>{const m=b.getTrackState(o.id),y=b.selectedMapTrackId===o.id,w=he[o.id]||he.custom;return`
          <g
            class="map-pin-group ${m.active?"is-active":""} ${y?"is-selected":""} ${o.isCustom?"is-custom":""}"
            transform="translate(${o.mapX}, ${o.mapY})"
            data-pin-id="${j(o.id)}"
            role="button"
            tabindex="0"
            aria-label="${j(o.name)} · ${m.active?"播放中":"未开启"}"
          >
            ${m.active?'<circle class="pin-ripple" r="18" /><circle class="pin-ripple pin-ripple-2" r="18" />':""}
            <circle class="pin-hit-area" r="28" fill="transparent" />
            <circle class="pin-body" r="17" />
            <g transform="translate(-9, -9)" class="pin-svg-icon">${w}</g>
            <g transform="translate(0, 29)">
              <rect class="pin-label-bg" x="-42" y="-10" width="84" height="20" rx="10" />
              <text class="pin-label-txt" text-anchor="middle" y="4">${j(o.shortName)}</text>
            </g>
          </g>
        `}).join("")};let p=null;const h=()=>{const f=l();let o=b.selectedMapTrackId?b.getTrackById(b.selectedMapTrackId):void 0;if(o||(o=b.getActiveTracks()[0]||f[0]),!o){p=null,c.innerHTML=`
        <div class="empty-block">
          <div class="empty-icon">🎙️</div>
          <h3>还没有自定义的角落收录</h3>
          <p>点击地图任意空白处，或前往收录台录制一段属于你的生活环境声。</p>
          <button id="empty-collect-btn" class="btn btn-primary btn-sm" type="button">前往收录新声景</button>
        </div>
      `,c.querySelector("#empty-collect-btn")?.addEventListener("click",()=>O("collect"));return}const m=b.getTrackState(o.id),y=Math.round(m.volume*100),w=Math.round(m.pan*100),k=le[o.category];if(p===o.id){const q=c.querySelector("#insp-vol"),x=c.querySelector("#insp-vol-num"),M=c.querySelector("#insp-pan"),B=c.querySelector("#insp-pan-num"),R=c.querySelector("#insp-toggle-btn");q&&document.activeElement!==q&&(q.value=String(y)),x&&(x.textContent=`${y}%`),M&&document.activeElement!==M&&(M.value=String(w)),B&&(B.textContent=ye(m.pan)),R&&(R.className=`btn ${m.active?"btn-accent-live":"btn-primary"}`,R.textContent=m.active?"❚❚ 暂停此声景":"▶ 开启此声景");return}p=o.id,c.innerHTML=`
      <div class="inspector-top">
        <span class="badge-pill">${k.label}</span>
        <span class="mono-num">${j(o.timeOfDay)} · ${j(o.weather)}</span>
      </div>

      <h3 class="inspector-title">${j(o.name)}</h3>
      <div class="inspector-loc">📍 ${j(o.location)}</div>

      <blockquote class="inspector-story">“${j(o.story)}”</blockquote>

      <div class="inspector-controls">
        <div class="control-line">
          <label for="insp-vol">轨道音量</label>
          <input id="insp-vol" class="studio-slider" type="range" min="0" max="100" value="${y}" />
          <span id="insp-vol-num" class="mono-num">${y}%</span>
        </div>
        <div class="control-line">
          <label for="insp-pan">立体声像</label>
          <input id="insp-pan" class="studio-slider" type="range" min="-100" max="100" value="${w}" />
          <span id="insp-pan-num" class="mono-num">${ye(m.pan)}</span>
        </div>
      </div>

      <div class="inspector-actions">
        <button id="insp-toggle-btn" class="btn ${m.active?"btn-accent-live":"btn-primary"}" type="button">
          ${m.active?"❚❚ 暂停此声景":"▶ 开启此声景"}
        </button>
        <button id="insp-mixer-btn" class="btn btn-soft" type="button">🎚️ 去混音台</button>
        <button id="insp-postcard-btn" class="btn btn-outline btn-sm" type="button">🖼️ 存明信片</button>
        ${o.isCustom?'<button id="insp-del-btn" class="btn btn-ghost btn-sm" type="button">🗑️ 移除地标</button>':""}
      </div>

      <div class="inspector-foot-hint">
        💡 提示：多个地标可同时点亮叠加混音，或在地图空白处点击直接钉入你的新录音。
      </div>
    `;const T=o,S=o.id;c.querySelector("#insp-toggle-btn").addEventListener("click",()=>{b.toggleTrack(S)}),c.querySelector("#insp-mixer-btn").addEventListener("click",()=>{O("mixer")}),c.querySelector("#insp-postcard-btn").addEventListener("click",()=>{const q=b.getActiveTracks(),x=q.length>0?q.map(M=>({name:M.name,volumePct:Math.round(b.getTrackState(M.id).volume*100)})):[{name:T.name,volumePct:Math.round(m.volume*100)}];xe({title:T.name,subtitle:`📍 ${T.location} · ${T.timeOfDay} ${T.weather}`,coords:pe(T.mapX,T.mapY),quote:T.story,badge:le[T.category].label,tracks:x,theme:b.theme}),A(`已生成「${T.name}」高清声景明信片 PNG 🖼️`,"success")}),c.querySelector("#insp-vol").addEventListener("input",q=>{const x=Number(q.currentTarget.value);c.querySelector("#insp-vol-num").textContent=`${x}%`,b.setTrackVolume(S,x/100)}),c.querySelector("#insp-pan").addEventListener("input",q=>{const x=Number(q.currentTarget.value)/100;c.querySelector("#insp-pan-num").textContent=ye(x),b.setTrackPan(S,x)}),c.querySelector("#insp-del-btn")?.addEventListener("click",()=>{b.removeCustomTrack(S)})};r.addEventListener("click",f=>{const o=f.target.closest("[data-map-cat]");o&&(t=o.dataset.mapCat,g(),d(),h())}),e.addEventListener("mousemove",f=>{const o=e.getBoundingClientRect(),m=Math.round((f.clientX-o.left)/o.width*960),y=Math.round((f.clientY-o.top)/o.height*560);i.textContent=pe(m,y)}),e.addEventListener("click",f=>{const o=f.target.closest("[data-pin-id]");if(o){const k=o.dataset.pinId;b.selectedMapTrackId=k,b.toggleTrack(k);return}if(window.innerWidth<=760)return;const m=e.getBoundingClientRect(),y=Math.max(40,Math.min(920,Math.round((f.clientX-m.left)/m.width*960))),w=Math.max(40,Math.min(520,Math.round((f.clientY-m.top)/m.height*560)));O("collect",{x:y,y:w})});const u=()=>{const f=l();n.innerHTML=f.map(o=>{const m=b.getTrackState(o.id),y=b.selectedMapTrackId===o.id;return`
          <button
            class="map-quick-chip ${m.active?"is-active":""} ${y?"is-selected":""}"
            data-quick-track="${j(o.id)}"
            type="button"
          >
            <span class="status-led ${m.active?"is-live":""}"></span>
            <span>${j(o.shortName)}</span>
          </button>
        `}).join("")};n.addEventListener("click",f=>{const o=f.target.closest("[data-quick-track]");if(!o)return;const m=o.dataset.quickTrack;b.selectedMapTrackId=m,b.toggleTrack(m)});const v=()=>{g(),d(),u(),h()};return v(),b.subscribe(v)}function Je(s,t){let e=0,a=!0;const n=s.getContext("2d");if(!n)return()=>{};const i=()=>{!a||document.hidden||e||(e=window.requestAnimationFrame(r))},r=()=>{if(e=0,!a||document.hidden)return;const l=Math.min(window.devicePixelRatio||1,2),g=s.getBoundingClientRect(),d=Math.max(240,Math.floor(g.width)),p=Math.max(88,Math.floor(g.height));(s.width!==Math.floor(d*l)||s.height!==Math.floor(p*l))&&(s.width=Math.floor(d*l),s.height=Math.floor(p*l)),n.setTransform(l,0,0,l,0,0);const u=b.theme==="dark"?"#0B1218":"#0F1A22",v="rgba(45, 212, 191, 0.12)",f="#2DD4BF",o="#FB923C";n.fillStyle=u,n.fillRect(0,0,d,p),n.strokeStyle=v,n.lineWidth=1,n.beginPath(),n.moveTo(0,p/2),n.lineTo(d,p/2);for(let T=d/6;T<d;T+=d/6)n.moveTo(T,0),n.lineTo(T,p);n.stroke();const{timeDomain:m,frequency:y,db:w}=b.engine.getVisualizerData(),k=b.getActiveTracks().length;if(t){const T=k===0||!Number.isFinite(w)?"-∞ dB":`${w.toFixed(1)} dB`;t(T)}if(k===0||b.isMuted||!m||!y)n.strokeStyle="rgba(45, 212, 191, 0.35)",n.lineWidth=1.6,n.beginPath(),n.moveTo(0,p/2),n.lineTo(d,p/2),n.stroke();else if(b.vizMode==="wave"){n.strokeStyle=f,n.lineWidth=2,n.beginPath();const T=Math.max(1,Math.floor(m.length/d));let S=0;for(let q=0;q<m.length;q+=T){const x=(m[q]-128)/128,M=p/2+x*(p*.42);S===0?n.moveTo(S,M):n.lineTo(S,M),S+=d/(m.length/T)}n.stroke()}else{const S=(d-24)/44,q=Math.floor(y.length*.48);for(let x=0;x<44;x++){const M=Math.floor(x/44*q),B=y[M]/255,R=Math.max(3,B*(p-22)),P=12+x*S,D=p-10-R;n.fillStyle=B>.72?o:f,n.fillRect(P+1,D,Math.max(2,S-3),R)}}i()},c=()=>{document.hidden?e&&(window.cancelAnimationFrame(e),e=0):i()};return document.addEventListener("visibilitychange",c),i(),()=>{a=!1,document.removeEventListener("visibilitychange",c),e&&(window.cancelAnimationFrame(e),e=0)}}function Ke(s){let t=0,e=!0,a=0;const n=s.getContext("2d");if(!n)return()=>{};const i=()=>{!e||document.hidden||t||(t=window.requestAnimationFrame(r))},r=()=>{if(t=0,!e||document.hidden)return;const l=Math.min(window.devicePixelRatio||1,2),g=s.getBoundingClientRect(),d=Math.max(160,Math.round(g.width||260)),p=Math.round(d*l);(s.width!==p||s.height!==p)&&(s.width=p,s.height=p),n.setTransform(l,0,0,l,0,0),n.clearRect(0,0,d,d);const{rms:h}=b.engine.getVisualizerData(),u=b.getActiveTracks().length>0&&!b.isMuted;a+=u?.018:.008;const v=d/260,f=d/2,o=d/2,m=u?Math.min(1,h*5.2):0,y=Math.sin(a)*7*v;for(let w=2;w>=0;w--){const k=(58+w*24)*v+y*(w*.45+.5)+m*18*v;n.beginPath(),n.arc(f,o,Math.max(8,k),0,Math.PI*2),n.fillStyle=w===0?"rgba(20, 184, 166, 0.24)":w===1?"rgba(20, 184, 166, 0.12)":"rgba(20, 184, 166, 0.06)",n.fill()}if(b.timer.running&&b.timer.totalSeconds>0){const w=b.timer.remainingSeconds/b.timer.totalSeconds;n.beginPath(),n.arc(f,o,108*v,-Math.PI/2,-Math.PI/2+Math.PI*2*w),n.strokeStyle=b.timer.fading?"#FB923C":"#14B8A6",n.lineWidth=4.5*v,n.lineCap="round",n.stroke()}i()},c=()=>{document.hidden?t&&(window.cancelAnimationFrame(t),t=0):i()};return document.addEventListener("visibilitychange",c),i(),()=>{e=!1,document.removeEventListener("visibilitychange",c),t&&(window.cancelAnimationFrame(t),t=0)}}function z(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function Be(s){if(Math.abs(s)<.08)return"C";const t=Math.round(Math.abs(s)*100);return s<0?`L${t}`:`R${t}`}function et(s,t){let e=!1;const a=t.get("mix");a&&b.applyMixFromParam(a).then(x=>{x&&A("已加载分享的专属声景混音配方 ✨","success")}),s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">多轨声学混音台</h2>
        <p class="page-desc">实时调节 ${ie.length} 组程序化声景与自定义录音的音量、立体声像（L/R）、空间暖度与自然混响，打造专属背景音场。</p>
      </div>
      <div class="page-head-actions">
        <button id="mixer-random-btn" class="btn btn-outline btn-sm" type="button">🎲 随机灵感</button>
        <button id="mixer-postcard-btn" class="btn btn-outline btn-sm" type="button">🖼️ 存明信片</button>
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
        <div class="monitor-tools">
          <button id="mixer-active-only-btn" class="filter-pill" type="button">仅看运行中</button>
          <div class="segmented-switch" role="group" aria-label="示波模式">
            <button id="viz-wave-btn" class="seg-btn is-active" type="button">波形 Wave</button>
            <button id="viz-spec-btn" class="seg-btn" type="button">频谱 Spec</button>
          </div>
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

        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-reverb">空间混响 Space Reverb</label>
            <span id="mixer-reverb-val" class="mono-num">微润 18%</span>
          </div>
          <input id="mixer-reverb" class="studio-slider" type="range" min="0" max="100" value="18" />
        </div>

        <div class="bus-actions">
          <button id="mixer-mute-btn" class="btn btn-outline btn-sm" type="button">🔇 静音 / 恢复</button>
          <button id="mixer-clear-btn" class="btn btn-ghost btn-sm" type="button">清空全轨</button>
          <button id="mixer-focus-btn" class="btn btn-soft btn-sm" type="button">⏱️ 专注定时</button>
        </div>
      </div>
    </section>

    <!-- 分类筛选条 -->
    <div id="mixer-cat-bar" class="mixer-filter-bar pill-group" role="group" aria-label="按类别筛选声轨"></div>

    <!-- 多轨推子矩阵 -->
    <section class="mixer-channels-grid" id="mixer-channels-grid" aria-label="多轨声景推子列表"></section>
  `;const n=s.querySelector("#mixer-scope-canvas"),i=s.querySelector("#mixer-db-readout"),r=s.querySelector("#mixer-active-count"),c=s.querySelector("#mixer-active-only-btn"),l=s.querySelector("#viz-wave-btn"),g=s.querySelector("#viz-spec-btn"),d=s.querySelector("#mixer-master-vol"),p=s.querySelector("#mixer-master-val"),h=s.querySelector("#mixer-warmth"),u=s.querySelector("#mixer-warmth-val"),v=s.querySelector("#mixer-reverb"),f=s.querySelector("#mixer-reverb-val"),o=s.querySelector("#mixer-channels-grid"),m=s.querySelector("#mixer-cat-bar"),y=s.querySelector("#mixer-save-form");let w="all";const k=Je(n,x=>{i.textContent=x});l.addEventListener("click",()=>b.setVizMode("wave")),g.addEventListener("click",()=>b.setVizMode("spectrum")),d.addEventListener("input",()=>{b.setMasterVolume(Number(d.value)/100)}),h.addEventListener("input",()=>{b.setWarmth(Number(h.value)/100)}),v.addEventListener("input",()=>{b.setReverb(Number(v.value)/100)}),s.querySelector("#mixer-random-btn").addEventListener("click",()=>{b.applyRandomInspirationMix()}),s.querySelector("#mixer-postcard-btn").addEventListener("click",()=>{const x=b.getActiveTracks();if(x.length===0){A("请先开启至少 1 条声轨再生成混音明信片","error");return}const M=x[0];xe({title:x.length===1?M.name:`${M.shortName} · 多轨私享混音`,subtitle:`${x.length} 轨立体声场 · 混响 ${Math.round(b.reverb*100)}%`,coords:"LIVE MIX STUDIO · 60FPS",quote:M.story,badge:"多轨混音配方",tracks:x.map(B=>({name:B.shortName,volumePct:Math.round(b.getTrackState(B.id).volume*100)})),theme:b.theme}),A("🖼️ 已生成并下载当前混音明信片 PNG","success")}),s.querySelector("#mixer-mute-btn").addEventListener("click",()=>{b.toggleMuteOrStartDefault()}),s.querySelector("#mixer-clear-btn").addEventListener("click",()=>b.clearAllTracks()),s.querySelector("#mixer-focus-btn").addEventListener("click",()=>O("focus")),s.querySelector("#mixer-share-btn").addEventListener("click",async()=>{const x=b.encodeCurrentMixParam();if(!x){A("请先开启至少 1 条声轨再生成分享链接","error");return}const M=Re("mixer",{mix:x});try{await navigator.clipboard.writeText(M),A("已复制当前混音直达链接，发给好友点开即听 🔗","success")}catch{A(M)}}),s.querySelector("#mixer-save-open").addEventListener("click",()=>{y.hidden=!y.hidden,y.hidden||s.querySelector("#mixer-recipe-name").focus()}),s.querySelector("#mixer-save-cancel").addEventListener("click",()=>{y.hidden=!0}),y.addEventListener("submit",x=>{x.preventDefault();const M=s.querySelector("#mixer-recipe-name"),B=s.querySelector("#mixer-recipe-tag");b.saveCurrentMixAsRecipe(M.value,B.value)&&(y.reset(),y.hidden=!0)});let T="";const S=()=>{const x=b.getAllTracks(),M=b.getActiveTracks();r.textContent=`${M.length} / ${x.length} 轨运行`,c.classList.toggle("is-active",e),l.classList.toggle("is-active",b.vizMode==="wave"),g.classList.toggle("is-active",b.vizMode==="spectrum");const B=Math.round(b.masterVolume*100);document.activeElement!==d&&(d.value=String(B)),p.textContent=`${B}%`;const R=Math.round(b.warmth*100);document.activeElement!==h&&(h.value=String(R)),u.textContent=R<15?"通透":R<60?`柔和 ${R}%`:`暖绒助眠 ${R}%`;const P=Math.round(b.reverb*100);document.activeElement!==v&&(v.value=String(P)),f.textContent=P<6?"干声":P<45?`微润 ${P}%`:`大厅回响 ${P}%`;const D=["all","nature","city","indoor","custom"];m.innerHTML=D.map(C=>{const E=C==="all"?x.length:x.filter(G=>G.category===C).length;return`
          <button
            class="filter-pill ${w===C?"is-active":""}"
            data-mixer-cat="${C}"
            type="button"
          >${le[C].label} (${E})</button>
        `}).join("");const te=w==="all"?x:x.filter(C=>C.category===w),$=e?te.filter(C=>b.getTrackState(C.id).active):te;if($.length===0){T="__empty__",o.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0 0 12px;">当前筛选下没有声轨。可以点击下方按钮随机组合灵感，或重置筛选查看全部 ${x.length} 轨。</p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button id="empty-random-mix" class="btn btn-primary btn-sm" type="button">🎲 随机灵感混音</button>
            <button id="empty-show-all" class="btn btn-outline btn-sm" type="button">显示全部声轨</button>
          </div>
        </div>
      `;return}const V=$.map(C=>C.id).join("|");if(V!==T){T=V,o.innerHTML=$.map(C=>{const E=b.getTrackState(C.id),G=b.soloTrackId===C.id,H=Math.round(E.volume*100),Q=Math.round(E.pan*100),re=he[C.id]||he.custom;return`
            <article class="surface-card channel-card ${E.active?"is-active":""}" data-channel-id="${z(C.id)}">
              <div class="channel-top">
                <button class="channel-power-btn ${E.active?"is-on":""}" data-ch-toggle="${z(C.id)}" type="button" title="开关此声轨">
                  <svg viewBox="0 0 18 18" width="18" height="18" fill="none">${re}</svg>
                </button>
                <div class="channel-meta">
                  <div class="channel-name-row">
                    <strong class="channel-name">${z(C.name)}</strong>
                    <span class="badge-pill badge-subtle">${le[C.category].label}</span>
                  </div>
                  <div class="channel-sub">${z(C.location)} · ${z(C.weather)}</div>
                </div>
                <button
                  class="solo-btn ${G?"is-solo":""}"
                  data-ch-solo="${z(C.id)}"
                  type="button"
                  title="独奏试听 Solo"
                >S</button>
              </div>

              <div class="channel-faders">
                <div class="fader-row">
                  <span class="fader-tag">VOL</span>
                  <input class="studio-slider" data-ch-vol="${z(C.id)}" type="range" min="0" max="100" value="${H}" />
                  <span class="mono-num fader-num" data-ch-vol-num="${z(C.id)}">${E.active?`${H}%`:"OFF"}</span>
                </div>
                <div class="fader-row">
                  <span class="fader-tag">PAN</span>
                  <input class="studio-slider slider-pan" data-ch-pan="${z(C.id)}" type="range" min="-100" max="100" value="${Q}" />
                  <button
                    class="pan-reset-btn mono-num fader-num"
                    data-ch-pan-reset="${z(C.id)}"
                    type="button"
                    title="点击将声像回中 (C)"
                  >${Be(E.pan)}</button>
                </div>
              </div>
            </article>
          `}).join("");return}$.forEach(C=>{const E=o.querySelector(`[data-channel-id="${C.id}"]`);if(!E)return;const G=b.getTrackState(C.id),H=b.soloTrackId===C.id,Q=Math.round(G.volume*100),re=Math.round(G.pan*100);E.classList.toggle("is-active",G.active),E.querySelector("[data-ch-toggle]")?.classList.toggle("is-on",G.active),E.querySelector("[data-ch-solo]")?.classList.toggle("is-solo",H);const oe=E.querySelector("[data-ch-vol]");oe&&document.activeElement!==oe&&(oe.value=String(Q));const se=E.querySelector("[data-ch-vol-num]");se&&(se.textContent=G.active?`${Q}%`:"OFF");const W=E.querySelector("[data-ch-pan]");W&&document.activeElement!==W&&(W.value=String(re));const ce=E.querySelector("[data-ch-pan-reset]");ce&&(ce.textContent=Be(G.pan))})};m.addEventListener("click",x=>{const M=x.target.closest("[data-mixer-cat]");M&&(w=M.dataset.mixerCat,S())}),c.addEventListener("click",()=>{e=!e,S()}),o.addEventListener("click",x=>{const M=x.target;if(M.closest("#empty-random-mix")){b.applyRandomInspirationMix();return}if(M.closest("#empty-show-all")){e=!1,w="all",S();return}const B=M.closest("[data-ch-toggle]");if(B){b.toggleTrack(B.dataset.chToggle);return}const R=M.closest("[data-ch-solo]");if(R){b.toggleSolo(R.dataset.chSolo);return}const P=M.closest("[data-ch-pan-reset]");P&&(b.setTrackPan(P.dataset.chPanReset,0),A("立体声像已回中 (C)"))}),o.addEventListener("input",x=>{const M=x.target;M.dataset.chVol?b.setTrackVolume(M.dataset.chVol,Number(M.value)/100):M.dataset.chPan&&b.setTrackPan(M.dataset.chPan,Number(M.value)/100)}),S();const q=b.subscribe(S);return()=>{k(),q()}}const tt=["全部","深度专注","自然放空","独处疗愈","助眠小憩"];function _(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function nt(s){let t="全部";s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">场景配方与私人声景档案</h2>
        <p class="page-desc">一键唤醒 ${F.length} 组精选城市生活与助眠瞬间，按心境筛选配方、导出声景明信片，并支持 JSON 跨设备备份。</p>
      </div>
      <div class="page-head-actions">
        <button id="scenes-export-btn" class="btn btn-outline btn-sm" type="button">💾 导出配方备份</button>
        <button id="scenes-import-btn" class="btn btn-outline btn-sm" type="button">📂 导入备份</button>
        <input id="scenes-import-file" type="file" accept="application/json" hidden />
      </div>
    </div>

    <!-- 内置精选配方 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>✨ 策展生活场景配方（${F.length} 组）</h3>
        <div id="recipe-tag-filters" class="pill-group" role="tablist" aria-label="配方心境筛选"></div>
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
  `;const e=s.querySelector("#recipe-tag-filters"),a=s.querySelector("#builtin-recipes-grid"),n=s.querySelector("#user-recipes-grid"),i=s.querySelector("#custom-tracks-grid"),r=s.querySelector("#scenes-save-form"),c=s.querySelector("#scenes-import-file"),l=h=>{const u=b.activePresetId===h.id,v=Object.entries(h.mix).map(([f,o])=>{const m=b.getTrackById(f),y=Math.round(o*100);return`
          <div class="mix-bar-row">
            <span>${_(m?.shortName??f)}</span>
            <div class="mix-bar-track"><div class="mix-bar-fill" style="width:${y}%"></div></div>
            <span class="mono-num">${y}%</span>
          </div>
        `}).join("");return`
      <article class="surface-card recipe-card ${u?"is-active":""}">
        <div class="recipe-card-top">
          <span class="badge-pill">${_(h.tag||"场景")}</span>
          ${u?'<span class="live-chip">● 正在播放</span>':""}
        </div>
        <h4 class="recipe-card-title">${_(h.name)}</h4>
        <p class="recipe-card-desc">${_(h.desc)}</p>
        <div class="mix-bars">${v}</div>
        <div class="recipe-card-actions">
          <button class="btn ${u?"btn-accent-live":"btn-primary"} btn-sm" data-apply-recipe="${_(h.id)}" type="button">
            ${u?"重新加载":"▶ 一键启声"}
          </button>
          <button class="btn btn-soft btn-sm" data-share-recipe="${_(h.id)}" type="button">🔗 分享</button>
          <button class="btn btn-outline btn-sm" data-postcard-recipe="${_(h.id)}" type="button" title="导出高清声景明信片 PNG">🖼️ 明信片</button>
          ${h.isCustom?`<button class="btn btn-ghost btn-sm" data-del-recipe="${_(h.id)}" type="button">删除</button>`:""}
        </div>
      </article>
    `},g=()=>{e.innerHTML=tt.map(u=>`
        <button
          class="filter-pill ${t===u?"is-active":""}"
          data-recipe-tag="${u}"
          type="button"
        >${u}</button>
      `).join("");const h=t==="全部"?F:F.filter(u=>u.tag===t);a.innerHTML=h.map(l).join(""),b.savedRecipes.length===0?n.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">还没有保存的个人配方。去「混音台」调出你喜欢的比例，点一下「＋ 保存为配方」即可随时复用。</p>
        </div>
      `:n.innerHTML=b.savedRecipes.map(l).join(""),b.customTracks.length===0?i.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">尚未收录自定义角落声景。支持麦克风现场录制 20 秒或上传本地短音频，存入 IndexedDB 持久循环播放。</p>
        </div>
      `:i.innerHTML=b.customTracks.map(u=>{const v=b.getTrackState(u.id);return`
            <article class="surface-card recipe-card ${v.active?"is-active":""}">
              <div class="recipe-card-top">
                <span class="badge-pill">自定义收录</span>
                <span class="mono-num">${_(u.timeOfDay)} · ${_(u.weather)}</span>
              </div>
              <h4 class="recipe-card-title">${_(u.name)}</h4>
              <p class="recipe-card-desc">📍 ${_(u.location)} — ${_(u.story)}</p>
              <div class="recipe-card-actions">
                <button class="btn ${v.active?"btn-accent-live":"btn-primary"} btn-sm" data-play-custom="${_(u.id)}" type="button">
                  ${v.active?"❚❚ 暂停":"▶ 播放"}
                </button>
                <button class="btn btn-soft btn-sm" data-locate-custom="${_(u.id)}" type="button">🗺️ 地图定位</button>
                <button class="btn btn-ghost btn-sm" data-del-custom="${_(u.id)}" type="button">删除</button>
              </div>
            </article>
          `}).join("")},d=async h=>{const u=h.target,v=u.closest("[data-recipe-tag]");if(v){t=v.dataset.recipeTag||"全部",g();return}const f=u.closest("[data-apply-recipe]");if(f){const S=f.dataset.applyRecipe,x=[...F,...b.savedRecipes].find(M=>M.id===S);x&&(await b.applyRecipe(x),A(`已唤醒场景配方「${x.name}」`,"success"));return}const o=u.closest("[data-share-recipe]");if(o){const S=o.dataset.shareRecipe,x=[...F,...b.savedRecipes].find(M=>M.id===S);if(x){const M=Object.entries(x.mix).map(([R,P])=>`${R}:${Math.round(P*100)}`).join(","),B=Re("mixer",{mix:M});try{await navigator.clipboard.writeText(B),A(`已复制「${x.name}」分享链接 🔗`,"success")}catch{A(B)}}return}const m=u.closest("[data-postcard-recipe]");if(m){const S=m.dataset.postcardRecipe,x=[...F,...b.savedRecipes].find(M=>M.id===S);x&&(xe({title:x.name,subtitle:`策展生活场景配方 · ${Object.keys(x.mix).length} 轨精调`,coords:"CURATED SOUNDSCAPE RECIPE",quote:x.desc,badge:x.tag||"场景配方",tracks:Object.entries(x.mix).map(([M,B])=>({name:b.getTrackById(M)?.shortName??M,volumePct:Math.round(B*100)})),theme:b.theme}),A(`🖼️ 已下载「${x.name}」高清明信片`,"success"));return}const y=u.closest("[data-del-recipe]");if(y){b.deleteSavedRecipe(y.dataset.delRecipe);return}const w=u.closest("[data-play-custom]");if(w){await b.toggleTrack(w.dataset.playCustom);return}const k=u.closest("[data-locate-custom]");if(k){b.selectedMapTrackId=k.dataset.locateCustom,O("map");return}const T=u.closest("[data-del-custom]");T&&await b.removeCustomTrack(T.dataset.delCustom)};s.addEventListener("click",d),s.querySelector("#scenes-save-current").addEventListener("click",()=>{r.hidden=!r.hidden}),s.querySelector("#scenes-save-cancel").addEventListener("click",()=>{r.hidden=!0}),r.addEventListener("submit",h=>{h.preventDefault();const u=s.querySelector("#scenes-recipe-name").value,v=s.querySelector("#scenes-recipe-tag").value;b.saveCurrentMixAsRecipe(u,v)&&(r.reset(),r.hidden=!0)}),s.querySelector("#scenes-go-collect").addEventListener("click",()=>O("collect")),s.querySelector("#scenes-export-btn").addEventListener("click",()=>{const h=new Blob([b.exportBackupJson()],{type:"application/json;charset=utf-8"}),u=URL.createObjectURL(h),v=document.createElement("a");v.href=u,v.download=`角落留声机-配方备份-${new Date().toISOString().slice(0,10)}.json`,v.click(),URL.revokeObjectURL(u),A("💾 已导出声景配方与偏好备份","success")}),s.querySelector("#scenes-import-btn").addEventListener("click",()=>c.click()),c.addEventListener("change",async()=>{const h=c.files?.[0];if(h)try{b.importBackupJson(await h.text()),A("📂 备份已导入恢复","success")}catch{A("备份文件格式无效，请选择本应用导出的 JSON 文件","error")}finally{c.value=""}}),g();const p=b.subscribe(g);return()=>{p(),s.removeEventListener("click",d)}}function at(s){const t=Math.floor(s/60),e=s%60;return`${String(t).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function st(s){let t=b.timer.mode||"focus",e=!1,a=0,n=0;s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">专注与助眠声场室</h2>
        <p class="page-desc">屏蔽多余控件的极简呼吸空间。支持 4-4-6 节拍呼吸引导与全屏沉浸模式，定时结束前 7 秒平滑淡出。</p>
      </div>
      <div class="page-head-actions">
        <span id="focus-today-stat" class="focus-today-stat mono-num">今日已沉淀 0 分钟</span>
        <div class="segmented-switch" role="group" aria-label="定时模式">
          <button id="mode-focus-btn" class="seg-btn ${t==="focus"?"is-active":""}" type="button">🍅 番茄专注</button>
          <button id="mode-sleep-btn" class="seg-btn ${t==="sleep"?"is-active":""}" type="button">🌙 助眠渐隐</button>
        </div>
      </div>
    </div>

    <div class="surface-card focus-sanctuary">
      <div class="focus-utility-row">
        <button id="focus-breath-btn" class="filter-pill" type="button">🫁 4-4-6 呼吸引导</button>
        <button id="focus-wakelock-btn" class="filter-pill" type="button">☀️ 屏幕常亮</button>
        <button id="focus-fullscreen-btn" class="filter-pill" type="button">⛶ 沉浸全屏</button>
      </div>

      <div class="focus-orb-stage">
        <canvas id="focus-orb-canvas" width="260" height="260" aria-label="声场呼吸光环"></canvas>
        <div class="focus-clock-overlay">
          <div id="focus-clock-digits" class="focus-digits">00:00</div>
          <div id="focus-clock-state" class="focus-substate">选择时长开始计时</div>
        </div>
      </div>

      <div id="breath-guide-pill" class="breath-guide-pill" hidden>
        <span id="breath-phase-dot" class="status-led is-live"></span>
        <span id="breath-phase-text">吸气 Inhale · 4s</span>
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
  `;const i=s.querySelector("#focus-orb-canvas"),r=s.querySelector("#focus-clock-digits"),c=s.querySelector("#focus-clock-state"),l=s.querySelector("#focus-stop-btn"),g=s.querySelector("#mode-focus-btn"),d=s.querySelector("#mode-sleep-btn"),p=s.querySelector("#focus-scene-chips"),h=s.querySelector("#focus-today-stat"),u=s.querySelector("#focus-breath-btn"),v=s.querySelector("#breath-guide-pill"),f=s.querySelector("#breath-phase-text"),o=s.querySelector("#focus-fullscreen-btn"),m=s.querySelector("#focus-wakelock-btn"),y=Ke(i),w=navigator;let k=!1,T=null;const S=async($=!1)=>{if(!w.wakeLock){$||A("当前浏览器不支持屏幕常亮接口","error"),k=!1,m.classList.remove("is-active");return}try{T=await w.wakeLock.request("screen"),m.classList.add("is-active"),m.textContent="☀️ 屏幕常亮中",$||A("已开启屏幕常亮，专注计时不息屏 ☀️")}catch{k=!1,m.classList.remove("is-active"),m.textContent="☀️ 屏幕常亮",$||A("屏幕常亮请求被系统拒绝","error")}},q=async($=!1)=>{if(T){try{await T.release()}catch{}T=null}m.classList.remove("is-active"),m.textContent="☀️ 屏幕常亮",$||A("已关闭屏幕常亮")};w.wakeLock||(m.hidden=!0),m.addEventListener("click",()=>{k=!k,k?S(!1):q(!1)});const x=()=>{document.visibilityState==="visible"&&k&&S(!0)};document.addEventListener("visibilitychange",x);const M=()=>{const $=(Date.now()-n)/1e3%14;if($<4){const V=Math.ceil(4-$);f.textContent=`缓缓吸气 Inhale · ${V}s`}else if($<8){const V=Math.ceil(8-$);f.textContent=`轻柔屏息 Hold · ${V}s`}else{const V=Math.ceil(14-$);f.textContent=`彻底呼气 Exhale · ${V}s`}};u.addEventListener("click",()=>{e=!e,u.classList.toggle("is-active",e),v.hidden=!e,e?(n=Date.now(),M(),a=window.setInterval(M,200),A("已开启 4-4-6 放松呼吸节拍 🫁")):a&&(window.clearInterval(a),a=0)});let B=!1;const R=()=>{const $=!!document.fullscreenElement||B;document.body.classList.toggle("is-immersive-focus",B),o.classList.toggle("is-active",$),o.textContent=$?"✕ 退出沉浸":"⛶ 沉浸全屏"};o.addEventListener("click",async()=>{if(B){B=!1,R();return}try{!document.fullscreenElement&&document.documentElement.requestFullscreen?await document.documentElement.requestFullscreen():document.fullscreenElement?await document.exitFullscreen():(B=!0,R(),A("已进入移动端沉浸专注模式 ✨"))}catch{B=!B,R(),A(B?"已进入沉浸专注模式 ✨":"已退出沉浸模式")}}),document.addEventListener("fullscreenchange",R),g.addEventListener("click",()=>{t="focus",g.classList.add("is-active"),d.classList.remove("is-active"),b.timer.running&&(b.timer.mode="focus"),b.setWarmth(.15),A("已切换至番茄专注模式（清澈通透声场）🍅")}),d.addEventListener("click",()=>{t="sleep",d.classList.add("is-active"),g.classList.remove("is-active"),b.timer.running&&(b.timer.mode="sleep"),b.setWarmth(.62),b.setReverb(.32),A("已自动柔化高频（暖绒滤镜 62% · 微润混响）🌙")});const P=Array.from(s.querySelectorAll("[data-mins]"));P.forEach($=>{$.addEventListener("click",()=>{b.startTimer(Number($.dataset.mins),t)})}),s.querySelector("#focus-custom-form").addEventListener("submit",$=>{$.preventDefault();const V=s.querySelector("#focus-custom-mins"),C=Math.max(1,Math.min(180,Number(V.value)||25));b.startTimer(C,t)}),l.addEventListener("click",()=>b.cancelTimer(!0)),p.addEventListener("click",$=>{const V=$.target.closest("[data-quick-preset]");if(!V)return;const C=F.find(E=>E.id===V.dataset.quickPreset);C&&(b.applyRecipe(C),A(`已切换声景「${C.name}」`))});const D=()=>{const $=b.timer;if(r.textContent=$.running?at($.remainingSeconds):"00:00",l.disabled=!$.running,h.textContent=`今日已沉淀 ${b.focusMinutesToday} 分钟`,P.forEach(E=>{const G=Number(E.dataset.mins);E.classList.toggle("is-active",$.running&&$.totalSeconds===G*60)}),$.fading)c.textContent="结束前 7 秒 · 声景正在温柔淡出…";else if($.running)c.textContent=$.mode==="sleep"?"助眠声场运行中 · 安心闭眼":"深度专注中 · 保持呼吸节奏";else{const E=b.getActiveTracks().length;c.textContent=E>0?`${E} 轨播放中 · 选时长定时`:"选择下方时长开启声场定时"}const V=t==="sleep"?"助眠小憩":"深度专注",C=[...F].sort((E,G)=>{const H=E.tag===V?0:1,Q=G.tag===V?0:1;return H-Q});p.innerHTML=C.map(E=>`
      <button
        class="filter-pill ${b.activePresetId===E.id?"is-active":""}"
        data-quick-preset="${E.id}"
        type="button"
      >${E.tag==="助眠小憩"?"🌙 ":""}${E.name}</button>
    `).join("")};D(),R();const te=b.subscribe(D);return()=>{y(),te(),a&&window.clearInterval(a),k=!1,q(!0),document.body.classList.remove("is-immersive-focus"),document.removeEventListener("visibilitychange",x),document.removeEventListener("fullscreenchange",R)}}const we=20,it=12*1024*1024;function rt(s,t){let e=Math.max(40,Math.min(920,Number(t.get("x"))||480)),a=Math.max(40,Math.min(520,Number(t.get("y"))||280)),n=null,i=null,r=null,c=null,l=null,g=0,d=0,p=0;const h=new Date,u=`${String(h.getHours()).padStart(2,"0")}:${String(h.getMinutes()).padStart(2,"0")}`;s.innerHTML=`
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
          <div class="bus-label-row" style="margin-bottom:8px;">
            <span class="mono-tag">声样波形预览 · 可循环入轨</span>
            <span id="preview-duration" class="mono-num"></span>
          </div>
          <canvas id="collect-waveform-canvas" class="collect-waveform-canvas" height="60"></canvas>
          <audio id="preview-audio" controls style="width:100%;"></audio>
        </div>

        <!-- 地图落点微调 -->
        <div class="mini-pin-picker">
          <div class="bus-label-row" style="margin-bottom:8px;">
            <span style="font-weight:700; font-size:0.86rem;">📍 地图落点位置（点击微调）</span>
            <span id="collect-coords-text" class="mono-num">${pe(e,a)}</span>
          </div>
          <svg id="mini-map-picker" class="mini-map-svg" viewBox="0 0 960 560" role="img" aria-label="点击选择地图标注坐标">
            <rect x="0" y="0" width="960" height="560" fill="var(--map-terrain)" />
            <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="var(--map-water)" />
            <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="var(--map-park)" />
            <path d="M 24 246 L 936 246 M 304 24 L 304 426 M 594 24 L 594 468" stroke="var(--map-road)" stroke-width="10" fill="none" />
            <g id="mini-pin-marker" transform="translate(${e}, ${a})">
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
              <input id="f-time" class="studio-input mono-num" type="text" value="${u}" maxlength="12" />
            </div>
          </div>

          <div class="form-field">
            <label for="f-memory">一句话记忆</label>
            <textarea id="f-memory" class="studio-textarea" rows="4" maxlength="120" placeholder="写下这段声音让你想起的画面、温度或心情..."></textarea>
          </div>

          <div id="form-error-banner" class="error-banner" hidden></div>

          <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap; margin-top:6px;">
            <button id="btn-cancel-collect" class="btn btn-outline" type="button">取消</button>
            <button id="btn-submit-collect" class="btn btn-primary" type="submit" disabled>
              📍 钉上地图并加入混音
            </button>
          </div>
        </form>
      </section>
    </div>
  `;const v=s.querySelector("#tab-mic"),f=s.querySelector("#tab-upload"),o=s.querySelector("#panel-mic"),m=s.querySelector("#panel-upload"),y=s.querySelector("#rec-dot"),w=s.querySelector("#rec-status"),k=s.querySelector("#rec-clock"),T=s.querySelector("#mic-meter-fill"),S=s.querySelector("#btn-rec-start"),q=s.querySelector("#btn-rec-stop"),x=s.querySelector("#btn-rec-reset"),M=s.querySelector("#rec-error-banner"),B=s.querySelector("#upload-error-banner"),R=s.querySelector("#audio-file-input"),P=s.querySelector("#upload-file-label"),D=s.querySelector("#audio-dropzone"),te=s.querySelector("#preview-box"),$=s.querySelector("#preview-audio"),V=s.querySelector("#preview-duration"),C=s.querySelector("#collect-waveform-canvas"),E=s.querySelector("#btn-submit-collect"),G=s.querySelector("#form-error-banner"),H=s.querySelector("#mini-map-picker"),Q=s.querySelector("#mini-pin-marker"),re=s.querySelector("#collect-coords-text"),oe=async L=>{const I=window.AudioContext||window.webkitAudioContext;if(!I)return;const ne=new I;try{const Z=await L.arrayBuffer(),U=await ne.decodeAudioData(Z);V.textContent=`${U.duration.toFixed(1)}s · ${U.sampleRate/1e3}kHz`;const Y=Math.min(window.devicePixelRatio||1,2),N=C.clientWidth||380,ae=60;C.width=Math.floor(N*Y),C.height=Math.floor(ae*Y);const J=C.getContext("2d");J.setTransform(Y,0,0,Y,0,0),J.clearRect(0,0,N,ae);const fe=U.getChannelData(0),ue=68,Me=Math.max(1,Math.floor(fe.length/ue)),Se=Math.max(2,(N-(ue-1)*2)/ue),Ve=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#0f766e";for(let de=0;de<ue;de++){let me=0;const qe=de*Me,Ge=Math.min(fe.length,qe+Me);for(let ve=qe;ve<Ge;ve++){const Ae=Math.abs(fe[ve]);Ae>me&&(me=Ae)}const Ce=Math.max(4,Math.min(ae-6,me*(ae-6)*1.15)),Pe=de*(Se+2),Ne=(ae-Ce)/2;J.fillStyle=Ve,J.globalAlpha=.4+Math.min(.6,me*.9),J.fillRect(Pe,Ne,Se,Ce)}J.globalAlpha=1}catch{V.textContent="已就绪"}finally{ne.close()}},se=L=>{i&&(URL.revokeObjectURL(i),i=null),n=L,L?(i=URL.createObjectURL(L),$.src=i,te.hidden=!1,E.disabled=!1,oe(L)):($.removeAttribute("src"),V.textContent="",te.hidden=!0,E.disabled=!0)},W=()=>{if(d&&(window.clearInterval(d),d=0),g&&(window.cancelAnimationFrame(g),g=0),r&&r.state==="recording")try{r.stop()}catch{}c?.getTracks().forEach(L=>L.stop()),c=null,l&&(l.close(),l=null),T.style.width="0%",y.classList.remove("is-recording")},ce=L=>{v.classList.toggle("is-active",L==="mic"),f.classList.toggle("is-active",L==="upload"),v.setAttribute("aria-selected",String(L==="mic")),f.setAttribute("aria-selected",String(L==="upload")),o.hidden=L!=="mic",m.hidden=L!=="upload",L==="upload"&&W()};v.addEventListener("click",()=>ce("mic")),f.addEventListener("click",()=>ce("upload")),s.querySelector("#collect-back-map").addEventListener("click",()=>O("map")),s.querySelector("#btn-cancel-collect").addEventListener("click",()=>O("map")),S.addEventListener("click",async()=>{if(M.hidden=!0,!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder>"u"){M.hidden=!1,M.textContent="当前浏览器或非 HTTPS 环境不支持麦克风录制，请切换至右侧「上传本地音频」。";return}try{W(),c=await navigator.mediaDevices.getUserMedia({audio:!0});const L=[];r=new MediaRecorder(c),r.ondataavailable=N=>{N.data.size>0&&L.push(N.data)},r.onstop=()=>{const N=new Blob(L,{type:r?.mimeType||"audio/webm"});N.size>0&&(se(N),w.textContent="录制完成 · 可在下方试听或填写档案",x.hidden=!1),W(),S.disabled=!1,q.disabled=!0};const I=window.AudioContext||window.webkitAudioContext;l=new I;const ne=l.createMediaStreamSource(c),Z=l.createAnalyser();Z.fftSize=256,ne.connect(Z);const U=new Uint8Array(Z.frequencyBinCount),Y=()=>{Z.getByteFrequencyData(U);const N=U.reduce((ae,J)=>ae+J,0)/U.length;T.style.width=`${Math.min(100,Math.round(N/120*100))}%`,g=window.requestAnimationFrame(Y)};Y(),r.start(),p=Date.now(),y.classList.add("is-recording"),w.textContent="正在采集现场环境声…",S.disabled=!0,q.disabled=!1,x.hidden=!0,d=window.setInterval(()=>{const N=(Date.now()-p)/1e3;k.textContent=`${Math.min(we,N).toFixed(1)}s / ${we.toFixed(1)}s`,N>=we&&r?.stop()},100)}catch(L){W(),M.hidden=!1,M.textContent=L instanceof DOMException&&L.name==="NotAllowedError"?"麦克风权限被拒绝。请在浏览器地址栏允许麦克风权限，或直接切换「上传本地音频」。":"未检测到可用麦克风设备，建议切换「上传本地音频」导入已有录音。"}}),q.addEventListener("click",()=>{r&&r.state==="recording"&&r.stop()}),x.addEventListener("click",()=>{se(null),k.textContent="00.0s / 20.0s",w.textContent="准备就绪 · 点击开始采集环境声",x.hidden=!0});const Te=L=>{if(B.hidden=!0,!!L){if(!L.type.startsWith("audio/")){B.hidden=!1,B.textContent=`不支持的文件类型（${L.name}），请选择 MP3 / WAV / OGG / M4A / WebM 音频文件。`;return}if(L.size>it){B.hidden=!1,B.textContent=`音频文件超过 12 MB 上限（当前 ${(L.size/1024/1024).toFixed(1)} MB），请裁剪为 30 秒以内短循环片段。`;return}P.textContent=`已载入：${L.name} (${(L.size/1024).toFixed(0)} KB)`,se(L),A("音频载入成功，可先试听再钉上地图","success")}};return R.addEventListener("change",()=>{Te(R.files?.[0]),R.value=""}),D.addEventListener("dragover",L=>{L.preventDefault(),D.classList.add("is-drag")}),D.addEventListener("dragleave",()=>D.classList.remove("is-drag")),D.addEventListener("drop",L=>{L.preventDefault(),D.classList.remove("is-drag"),Te(L.dataTransfer?.files?.[0])}),H.addEventListener("click",L=>{const I=H.getBoundingClientRect();e=Math.max(40,Math.min(920,Math.round((L.clientX-I.left)/I.width*960))),a=Math.max(40,Math.min(520,Math.round((L.clientY-I.top)/I.height*560))),Q.setAttribute("transform",`translate(${e}, ${a})`),re.textContent=pe(e,a)}),s.querySelector("#collect-meta-form").addEventListener("submit",async L=>{if(L.preventDefault(),G.hidden=!0,!n){G.hidden=!1,G.textContent="请先完成麦克风录音或上传一段音频文件。";return}const I=s.querySelector("#f-title").value.trim(),ne=s.querySelector("#f-location").value.trim(),Z=s.querySelector("#f-weather").value,U=s.querySelector("#f-time").value.trim()||u,Y=s.querySelector("#f-memory").value.trim()||`收录于 ${ne} 的一段城市生活声景记忆。`;E.disabled=!0,E.textContent="正在写入声景档案…";try{await b.addCustomTrack({name:I,shortName:I.slice(0,6),location:ne,weather:Z,timeOfDay:U,story:Y,mapX:e,mapY:a},n),A(`已将「${I}」钉上声景地图并加入混音！`,"success"),O("map")}catch(N){G.hidden=!1,G.textContent=N instanceof Error?N.message:"保存失败，请检查浏览器存储权限。",E.disabled=!1,E.textContent="📍 钉上地图并加入混音"}}),()=>{W(),i&&URL.revokeObjectURL(i)}}let K=null;function Ee(){const{route:s,params:t}=Fe(window.location.hash),e=document.getElementById("route-outlet");if(e){switch(K&&(K(),K=null),document.querySelectorAll("[data-route-link]").forEach(a=>{const n=a.dataset.routeLink===s;a.classList.toggle("is-active",n),a.setAttribute("aria-current",n?"page":"false")}),e.classList.remove("route-enter"),e.offsetWidth,e.classList.add("route-enter"),s){case"map":K=Ze(e);break;case"mixer":K=et(e,t);break;case"scenes":K=nt(e);break;case"focus":K=st(e);break;case"collect":K=rt(e,t);break}window.scrollTo({top:0,behavior:"instant"})}}function $e(){const s=b.getActiveTracks().length,t=document.getElementById("nav-mixer-badge");t&&(t.textContent=String(s),t.hidden=s===0);const e=document.getElementById("btn-theme-toggle");e&&(e.textContent=b.theme==="dark"?"☀️":"🌙",e.title=b.theme==="dark"?"切换至晨雾亮色主题":"切换至夜幕暗色主题")}async function ot(){await b.initAsync();const s=document.getElementById("global-audio-dock");s&&Xe(s),b.subscribe($e),$e(),document.getElementById("btn-theme-toggle")?.addEventListener("click",()=>{b.applyTheme(b.theme==="dark"?"light":"dark")}),window.addEventListener("hashchange",Ee),document.addEventListener("keydown",t=>{const e=(document.activeElement?.tagName||"").toUpperCase();if(e==="INPUT"||e==="TEXTAREA"||e==="SELECT")return;if(t.code==="Space"){t.preventDefault(),b.toggleMuteOrStartDefault();return}const a={1:"map",2:"mixer",3:"scenes",4:"focus",5:"collect"};a[t.key]&&!t.metaKey&&!t.ctrlKey&&!t.altKey&&O(a[t.key])}),window.location.hash?Ee():window.location.hash="#/map"}ot();

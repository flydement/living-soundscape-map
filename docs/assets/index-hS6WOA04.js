(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))a(t);new MutationObserver(t=>{for(const r of t)if(r.type==="childList")for(const s of r.addedNodes)s.tagName==="LINK"&&s.rel==="modulepreload"&&a(s)}).observe(document,{childList:!0,subtree:!0});function e(t){const r={};return t.integrity&&(r.integrity=t.integrity),t.referrerPolicy&&(r.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?r.credentials="include":t.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function a(t){if(t.ep)return;t.ep=!0;const r=e(t);fetch(t.href,r)}})();const _e=new Set(["map","mixer","scenes","focus","collect"]);function Fe(i=window.location.hash){const n=i.replace(/^#\/?/,"").trim(),[e,a=""]=n.split("?"),t=(e||"map").toLowerCase();return{route:_e.has(t)?t:"map",params:new URLSearchParams(a)}}function N(i,n){const e=new URLSearchParams;n&&Object.entries(n).forEach(([r,s])=>{e.set(r,String(s))});const a=e.toString(),t=`#/${i}${a?`?${a}`:""}`;window.location.hash!==t?window.location.hash=t:window.dispatchEvent(new HashChangeEvent("hashchange"))}function $e(i,n){const e=new URL(window.location.href);e.search="";const a=n?new URLSearchParams(n).toString():"";return e.hash=`#/${i}${a?`?${a}`:""}`,e.toString()}class De{ctx=null;masterBus=null;warmthFilter=null;dryGain=null;reverbConvolver=null;wetGain=null;masterGain=null;muteGain=null;compressor=null;analyser=null;noiseBuffers=null;tracks=new Map;customBuffers=new Map;customSources=new Map;masterVolume=.8;warmthAmount=0;reverbAmount=.18;isMuted=!1;timeDomainBuffer=null;frequencyBuffer=null;async ensureContext(){if(!this.ctx){const n=window.AudioContext||window.webkitAudioContext;if(!n)throw new Error("当前浏览器不支持 Web Audio API，请更换现代浏览器体验");this.ctx=new n,this.masterBus=this.ctx.createGain(),this.masterBus.gain.value=1,this.warmthFilter=this.ctx.createBiquadFilter(),this.warmthFilter.type="lowpass",this.warmthFilter.frequency.value=this._warmthToHz(this.warmthAmount),this.warmthFilter.Q.value=.65,this.dryGain=this.ctx.createGain(),this.dryGain.gain.value=1-this.reverbAmount*.25,this.reverbConvolver=this.ctx.createConvolver(),this.reverbConvolver.buffer=this._createReverbImpulse(this.ctx,2.2,2.8),this.wetGain=this.ctx.createGain(),this.wetGain.gain.value=this.reverbAmount*.55,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.masterVolume,this.muteGain=this.ctx.createGain(),this.muteGain.gain.value=this.isMuted?0:1,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=18,this.compressor.ratio.value=3.5,this.compressor.attack.value=.008,this.compressor.release.value=.22,this.analyser=this.ctx.createAnalyser(),this.analyser.fftSize=2048,this.analyser.smoothingTimeConstant=.82,this.masterBus.connect(this.warmthFilter),this.warmthFilter.connect(this.dryGain),this.dryGain.connect(this.masterGain),this.warmthFilter.connect(this.reverbConvolver),this.reverbConvolver.connect(this.wetGain),this.wetGain.connect(this.masterGain),this.masterGain.connect(this.muteGain),this.muteGain.connect(this.compressor),this.compressor.connect(this.analyser),this.analyser.connect(this.ctx.destination),this.timeDomainBuffer=new Uint8Array(new ArrayBuffer(this.analyser.fftSize)),this.frequencyBuffer=new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount)),this.noiseBuffers=this._createNoiseBuffers(this.ctx)}return this.ctx.state==="suspended"&&await this.ctx.resume(),this.ctx}_createReverbImpulse(n,e,a){const t=Math.floor(n.sampleRate*e),r=n.createBuffer(2,t,n.sampleRate);for(let s=0;s<2;s++){const u=r.getChannelData(s);for(let l=0;l<t;l++){const m=Math.pow(1-l/t,a);u[l]=(Math.random()*2-1)*m*.45}}return r}_warmthToHz(n){const e=Math.max(0,Math.min(1,n));return Math.round(18e3*Math.pow(1500/18e3,e))}_createNoiseBuffers(n){const e=n.sampleRate,t=e*5,r=Math.floor(e*.15),s=f=>{const g=n.createBuffer(2,t,e);for(let d=0;d<2;d++){const o=g.getChannelData(d);f(o,t);for(let c=0;c<r;c++){const h=c/r,p=t-r+c;o[p]=o[p]*(1-h)+o[c]*h}}return g},u=s((f,g)=>{for(let d=0;d<g;d++)f[d]=Math.random()*2-1}),l=s((f,g)=>{let d=0,o=0,c=0,h=0,p=0,v=0,w=0;for(let y=0;y<g;y++){const x=Math.random()*2-1;d=.99886*d+x*.0555179,o=.99332*o+x*.0750759,c=.969*c+x*.153852,h=.8665*h+x*.3104856,p=.55*p+x*.5329522,v=-.7616*v-x*.016898;const S=(d+o+c+h+p+v+w+x*.5362)*.11;w=x*.115926,f[y]=Math.max(-1,Math.min(1,S))}}),m=s((f,g)=>{let d=0;for(let o=0;o<g;o++){const c=Math.random()*2-1;d=(d+.02*c)/1.02,f[o]=Math.max(-1,Math.min(1,d*3.2))}});return{white:u,pink:l,brown:m}}_loopNoise(n,e=1){const t=this.ctx.createBufferSource();return t.buffer=this.noiseBuffers[n],t.loop=!0,t.playbackRate.value=e,t}_createPanner(n=0){if(!this.ctx||typeof this.ctx.createStereoPanner!="function")return null;const e=this.ctx.createStereoPanner();return e.pan.value=Math.max(-1,Math.min(1,n)),e}registerCustomAudio(n,e){this.customSources.set(n,e),this.customBuffers.delete(n)}removeCustomTrack(n){this.stopTrack(n),this.customSources.delete(n),this.customBuffers.delete(n)}async _getCustomBuffer(n){const e=this.customBuffers.get(n);if(e)return e;const a=this.customSources.get(n);if(!a)throw new Error(`找不到自定义音频资源：${n}`);const t=await this.ensureContext();let r;a instanceof Blob?r=await a.arrayBuffer():r=await(await fetch(a)).arrayBuffer();const s=await t.decodeAudioData(r.slice(0));return this.customBuffers.set(n,s),s}async setTrackState(n,e,a=.6,t=0){const r=Math.max(0,Math.min(1,Number(a)||0)),s=Math.max(-1,Math.min(1,Number(t)||0));if(!e||r<=.001){this.stopTrack(n);return}const u=await this.ensureContext();this.masterGain&&this.masterGain.gain.value<.005&&this.masterVolume>0&&(this.masterGain.gain.cancelScheduledValues(u.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,u.currentTime,.12));const l=this.tracks.get(n);if(l&&l.active){l.volume=r,l.pan=s,l.gainNode.gain.setTargetAtTime(r,u.currentTime,.08),l.panNode&&l.panNode.pan.setTargetAtTime(s,u.currentTime,.08);return}const m=u.createGain();m.gain.setValueAtTime(1e-4,u.currentTime);const f=this._createPanner(s);f?(m.connect(f),f.connect(this.masterBus)):m.connect(this.masterBus);let g=null;if(this.customSources.has(n)?g=await this._buildCustomTrack(n,m):g=this._buildProceduralTrack(n,m),!g){m.disconnect(),f?.disconnect();return}m.gain.setTargetAtTime(r,u.currentTime,.24),this.tracks.set(n,{active:!0,volume:r,pan:s,gainNode:m,panNode:f,stopFn:g})}setTrackPan(n,e){const a=this.tracks.get(n);if(!a||!this.ctx)return;const t=Math.max(-1,Math.min(1,e));a.pan=t,a.panNode&&a.panNode.pan.setTargetAtTime(t,this.ctx.currentTime,.06)}stopTrack(n){const e=this.tracks.get(n);if(!e)return;this.tracks.delete(n);const{gainNode:a,panNode:t,stopFn:r}=e;if(this.ctx){const s=this.ctx.currentTime;try{a.gain.cancelScheduledValues(s),a.gain.setTargetAtTime(1e-4,s,.11)}catch{}window.setTimeout(()=>{try{r()}catch{}try{a.disconnect(),t?.disconnect()}catch{}},380)}else r()}stopAll(){for(const n of Array.from(this.tracks.keys()))this.stopTrack(n)}setMasterVolume(n){this.masterVolume=Math.max(0,Math.min(1,Number(n)||0)),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,this.ctx.currentTime,.06))}setWarmth(n){this.warmthAmount=Math.max(0,Math.min(1,Number(n)||0)),this.ctx&&this.warmthFilter&&this.warmthFilter.frequency.setTargetAtTime(this._warmthToHz(this.warmthAmount),this.ctx.currentTime,.12)}setReverb(n){if(this.reverbAmount=Math.max(0,Math.min(1,Number(n)||0)),this.ctx&&this.dryGain&&this.wetGain){const e=this.ctx.currentTime;this.dryGain.gain.setTargetAtTime(1-this.reverbAmount*.25,e,.1),this.wetGain.gain.setTargetAtTime(this.reverbAmount*.55,e,.1)}}setMuted(n){this.isMuted=!!n,this.ctx&&this.muteGain&&(this.muteGain.gain.cancelScheduledValues(this.ctx.currentTime),this.muteGain.gain.setTargetAtTime(this.isMuted?0:1,this.ctx.currentTime,.08))}fadeOutAndStop(n=6,e){if(!this.ctx||!this.masterGain||this.tracks.size===0){this.stopAll(),e?.();return}const a=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(a),this.masterGain.gain.setValueAtTime(Math.max(.001,this.masterGain.gain.value),a),this.masterGain.gain.exponentialRampToValueAtTime(1e-4,a+n),window.setTimeout(()=>{this.stopAll(),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setValueAtTime(this.masterVolume,this.ctx.currentTime)),e?.()},n*1e3+250)}getActiveCount(){return this.tracks.size}getVisualizerData(){if(!this.analyser||!this.timeDomainBuffer||!this.frequencyBuffer)return{timeDomain:null,frequency:null,db:-1/0,rms:0};this.analyser.getByteTimeDomainData(this.timeDomainBuffer),this.analyser.getByteFrequencyData(this.frequencyBuffer);let n=0;const e=this.timeDomainBuffer.length;for(let r=0;r<e;r++){const s=(this.timeDomainBuffer[r]-128)/128;n+=s*s}const a=Math.sqrt(n/e),t=a>2e-4?20*Math.log10(a):-1/0;return{timeDomain:this.timeDomainBuffer,frequency:this.frequencyBuffer,db:t,rms:a}}async _buildCustomTrack(n,e){const a=await this._getCustomBuffer(n),t=this.ctx,r=t.createBufferSource();r.buffer=a,r.loop=!0;const s=t.createBiquadFilter();s.type="lowpass",s.frequency.value=12e3;const u=t.createGain();return u.gain.value=.85,r.connect(s),s.connect(u),u.connect(e),r.start(),()=>this._disposeNodes([r,s,u])}_buildProceduralTrack(n,e){switch(n){case"balcony-rain":return this._synthBalconyRain(e);case"breakfast-steam":return this._synthBreakfastSteam(e);case"late-subway":return this._synthLateSubway(e);case"afternoon-fan":return this._synthAfternoonFan(e);case"winter-hearth":return this._synthWinterHearth(e);case"library-clock":return this._synthLibraryClock(e);case"dusk-river":return this._synthDuskRiver(e);case"midnight-konbini":return this._synthMidnightKonbini(e);case"forest-breeze":return this._synthForestBreeze(e);case"vinyl-study":return this._synthVinylStudy(e);case"temple-chime":return this._synthTempleChime(e);case"night-cat-purr":return this._synthNightCatPurr(e);case"deep-pink-sleep":return this._synthDeepPinkSleep(e);case"distant-thunder":return this._synthDistantThunder(e);case"night-crickets":return this._synthNightCrickets(e);case"mountain-stream":return this._synthMountainStream(e);case"sleeper-train":return this._synthSleeperTrain(e);case"singing-bowl":return this._synthSingingBowl(e);default:return null}}_synthBalconyRain(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",1),u=e.createBiquadFilter();u.type="highpass",u.frequency.value=260;const l=e.createBiquadFilter();l.type="bandpass",l.frequency.value=1250,l.Q.value=.52;const m=e.createGain();m.gain.value=.34,s.connect(u),u.connect(l),l.connect(m),m.connect(n),s.start(),a.push(s,u,l,m);const f=this._loopNoise("brown",.9),g=e.createBiquadFilter();g.type="lowpass",g.frequency.value=230;const d=e.createGain();d.gain.value=.22,f.connect(g),g.connect(d),d.connect(n),f.start(),a.push(f,g,d);const o=()=>{if(!t||!this.ctx)return;const c=e.currentTime,h=e.createOscillator(),p=e.createGain(),v=e.createBiquadFilter(),w=this._createPanner((Math.random()*2-1)*.72),y=480+Math.random()*1250;h.type="sine",h.frequency.setValueAtTime(y*1.18,c),h.frequency.exponentialRampToValueAtTime(y,c+.032),v.type="bandpass",v.frequency.value=y,v.Q.value=2.4;const x=.025+Math.random()*.055,S=.035+Math.random()*.055;p.gain.setValueAtTime(1e-4,c),p.gain.linearRampToValueAtTime(x,c+.003),p.gain.exponentialRampToValueAtTime(1e-4,c+S),h.connect(v),v.connect(p),w?(p.connect(w),w.connect(n)):p.connect(n),h.start(c),h.stop(c+S+.02),r=window.setTimeout(o,75+Math.random()*290)};return o(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthBreakfastSteam(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",1.12),u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=1680,u.Q.value=.85;const l=e.createGain();l.gain.value=.19;const m=e.createOscillator();m.type="sine",m.frequency.value=.21;const f=e.createGain();f.gain.value=.065,m.connect(f),f.connect(l.gain),s.connect(u),u.connect(l),l.connect(n),s.start(),m.start(),a.push(s,u,l,m,f);const g=this._loopNoise("brown",1),d=e.createBiquadFilter();d.type="bandpass",d.frequency.value=310,d.Q.value=.75;const o=e.createGain();o.gain.value=.26,g.connect(d),d.connect(o),o.connect(n),g.start(),a.push(g,d,o);const c=(p=0)=>{if(!t||!this.ctx)return;const v=e.currentTime+p,w=2250+Math.random()*1450,y=this._createPanner((Math.random()*2-1)*.65),x=y||n;y&&y.connect(n),[1,1.52].forEach((S,k)=>{const M=e.createOscillator(),T=e.createGain();M.type="sine",M.frequency.setValueAtTime(w*S,v);const q=(k===0?.032:.015)*(.65+Math.random()*.5),B=k===0?.14:.09;T.gain.setValueAtTime(1e-4,v),T.gain.linearRampToValueAtTime(q,v+.0025),T.gain.exponentialRampToValueAtTime(1e-4,v+B),M.connect(T),T.connect(x),M.start(v),M.stop(v+B+.02)})},h=()=>{t&&(c(0),Math.random()<.42&&c(.14+Math.random()*.12),r=window.setTimeout(h,2400+Math.random()*4400))};return r=window.setTimeout(h,900),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthLateSubway(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("brown",.85),u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=160,u.Q.value=1.2;const l=e.createGain();l.gain.value=.42,s.connect(u),u.connect(l),l.connect(n),s.start(),a.push(s,u,l);const m=e.createOscillator();m.type="sine",m.frequency.value=57;const f=e.createOscillator();f.type="triangle",f.frequency.value=114;const g=e.createBiquadFilter();g.type="lowpass",g.frequency.value=180;const d=e.createGain();d.gain.value=.055,m.connect(g),f.connect(g),g.connect(d),d.connect(n),m.start(),f.start(),a.push(m,f,g,d);const o=this._loopNoise("pink",1),c=e.createBiquadFilter();c.type="bandpass",c.frequency.value=390,c.Q.value=1.25;const h=e.createOscillator();h.type="sine",h.frequency.value=.085;const p=e.createGain();p.gain.value=145,h.connect(p),p.connect(c.frequency);const v=e.createGain();v.gain.value=.16,o.connect(c),c.connect(v),v.connect(n),o.start(),h.start(),a.push(o,c,h,p,v);const w=(x,S)=>{if(!t||!this.ctx)return;const k=e.currentTime+x,M=e.createOscillator(),T=e.createGain();M.type="triangle",M.frequency.setValueAtTime(140*S,k),M.frequency.exponentialRampToValueAtTime(52*S,k+.075),T.gain.setValueAtTime(1e-4,k),T.gain.linearRampToValueAtTime(.14,k+.006),T.gain.exponentialRampToValueAtTime(1e-4,k+.09);const q=e.createBiquadFilter();q.type="lowpass",q.frequency.value=320,M.connect(q),q.connect(T),T.connect(n),M.start(k),M.stop(k+.11)},y=()=>{if(t){if(w(0,1),w(.165,.92),Math.random()<.25&&this.ctx){const x=e.currentTime,S=e.createOscillator(),k=e.createGain();S.type="sine",S.frequency.setValueAtTime(470+Math.random()*80,x),S.frequency.linearRampToValueAtTime(430+Math.random()*50,x+1.8),k.gain.setValueAtTime(1e-4,x),k.gain.linearRampToValueAtTime(.012,x+.65),k.gain.exponentialRampToValueAtTime(1e-4,x+1.85),S.connect(k),k.connect(n),S.start(x),S.stop(x+1.9)}r=window.setTimeout(y,1320+Math.random()*190)}};return y(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthAfternoonFan(n){const e=this.ctx,a=[],t=this._loopNoise("brown",1.05),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=265;const s=e.createOscillator();s.type="sine",s.frequency.value=96;const u=e.createGain();u.gain.value=.04;const l=e.createGain();l.gain.value=.34;const m=e.createOscillator();m.type="sine",m.frequency.value=5.6;const f=e.createGain();f.gain.value=.04,m.connect(f),f.connect(l.gain);const g=this._createPanner(0),d=e.createOscillator();d.type="sine",d.frequency.value=.135;const o=e.createGain();o.gain.value=.58,g&&(d.connect(o),o.connect(g.pan));const c=e.createGain();c.gain.value=.06,d.connect(c),c.connect(l.gain),t.connect(r),r.connect(l),s.connect(u),u.connect(l),g?(l.connect(g),g.connect(n),a.push(g)):l.connect(n),t.start(),s.start(),m.start(),d.start(),a.push(t,r,s,u,l,m,f,d,o,c);const h=this._loopNoise("white",1),p=e.createBiquadFilter();p.type="bandpass",p.frequency.value=4650,p.Q.value=5.2;const v=e.createBiquadFilter();v.type="bandpass",v.frequency.value=5950,v.Q.value=6;const w=e.createGain();w.gain.value=.032;const y=e.createOscillator();y.frequency.value=13.5;const x=e.createGain();x.gain.value=.011,y.connect(x),x.connect(w.gain);const S=e.createOscillator();S.frequency.value=.17;const k=e.createGain();return k.gain.value=.018,S.connect(k),k.connect(w.gain),h.connect(p),h.connect(v),p.connect(w),v.connect(w),w.connect(n),h.start(),y.start(),S.start(),a.push(h,p,v,w,y,x,S,k),()=>this._disposeNodes(a)}_synthWinterHearth(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("brown",.88),u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=148;const l=e.createGain();l.gain.value=.4;const m=e.createOscillator();m.frequency.value=.48;const f=e.createGain();f.gain.value=.09,m.connect(f),f.connect(l.gain),s.connect(u),u.connect(l),l.connect(n),s.start(),m.start(),a.push(s,u,l,m,f);const g=this._loopNoise("pink",1),d=e.createBiquadFilter();d.type="bandpass",d.frequency.value=460,d.Q.value=.85;const o=e.createGain();o.gain.value=.13,g.connect(d),d.connect(o),o.connect(n),g.start(),a.push(g,d,o);const c=()=>{if(!t||!this.ctx)return;const h=e.currentTime,p=Math.random()<.22,v=e.createBufferSource();v.buffer=this.noiseBuffers.white;const w=Math.random()*3.5,y=e.createBiquadFilter();y.type="bandpass",y.frequency.value=p?650+Math.random()*450:2300+Math.random()*3200,y.Q.value=p?2.2:1.8;const x=e.createGain(),S=p?.14+Math.random()*.14:.08+Math.random()*.16,k=p?.028:.007+Math.random()*.011;x.gain.setValueAtTime(1e-4,h),x.gain.linearRampToValueAtTime(S,h+.0012),x.gain.exponentialRampToValueAtTime(1e-4,h+k);const M=this._createPanner((Math.random()*2-1)*.65);v.connect(y),y.connect(x),M?(x.connect(M),M.connect(n)):x.connect(n),v.start(h,w,k+.015),r=window.setTimeout(c,90+Math.random()*560)};return c(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthLibraryClock(n){const e=this.ctx,a=[];let t=!0,r=null,s=null,u=!0;const l=this._loopNoise("pink",.92),m=e.createBiquadFilter();m.type="lowpass",m.frequency.value=310;const f=e.createGain();f.gain.value=.075,l.connect(m),m.connect(f),f.connect(n),l.start(),a.push(l,m,f);const g=()=>{if(!t||!this.ctx)return;const o=e.currentTime,c=u?840:655;u=!u;const h=e.createBufferSource();h.buffer=this.noiseBuffers.pink;const p=e.createBiquadFilter();p.type="bandpass",p.frequency.value=c,p.Q.value=4.5;const v=e.createGain();v.gain.setValueAtTime(1e-4,o),v.gain.linearRampToValueAtTime(.22,o+.0025),v.gain.exponentialRampToValueAtTime(1e-4,o+.042);const w=e.createOscillator();w.type="sine",w.frequency.setValueAtTime(c*.95,o),w.frequency.exponentialRampToValueAtTime(c*.72,o+.032);const y=e.createGain();y.gain.setValueAtTime(1e-4,o),y.gain.linearRampToValueAtTime(.055,o+.002),y.gain.exponentialRampToValueAtTime(1e-4,o+.036);const x=this._createPanner(u?-.14:.14),S=x||n;x&&x.connect(n),h.connect(p),p.connect(v),v.connect(S),w.connect(y),y.connect(S),h.start(o,Math.random()*2.5,.06),w.start(o),w.stop(o+.05)};g(),r=window.setInterval(g,1e3);const d=()=>{if(!t||!this.ctx)return;const o=e.currentTime,c=.28+Math.random()*.16,h=e.createBufferSource();h.buffer=this.noiseBuffers.pink;const p=e.createBiquadFilter();p.type="bandpass",p.frequency.setValueAtTime(920,o),p.frequency.exponentialRampToValueAtTime(2400,o+c*.55),p.frequency.exponentialRampToValueAtTime(1100,o+c),p.Q.value=1.6;const v=e.createGain();v.gain.setValueAtTime(1e-4,o),v.gain.linearRampToValueAtTime(.11,o+c*.42),v.gain.exponentialRampToValueAtTime(1e-4,o+c);const w=this._createPanner((Math.random()*2-1)*.45);h.connect(p),p.connect(v),w?(v.connect(w),w.connect(n)):v.connect(n),h.start(o,Math.random()*2.8,c+.04),s=window.setTimeout(d,4800+Math.random()*6800)};return s=window.setTimeout(d,2600),()=>{t=!1,r&&window.clearInterval(r),s&&window.clearTimeout(s),this._disposeNodes(a)}}_synthDuskRiver(n){const e=this.ctx,a=[],t=this._loopNoise("pink",1),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=620;const s=e.createGain();s.gain.value=.24;const u=e.createOscillator();u.frequency.value=.105;const l=e.createGain();l.gain.value=380,u.connect(l),l.connect(r.frequency);const m=e.createGain();m.gain.value=.13,u.connect(m),m.connect(s.gain),t.connect(r),r.connect(s),s.connect(n),t.start(),u.start(),a.push(t,r,s,u,l,m);const f=this._loopNoise("white",.96),g=e.createBiquadFilter();g.type="bandpass",g.frequency.value=820;const d=e.createGain();d.gain.value=.065;const o=e.createOscillator();o.frequency.value=.072;const c=e.createGain();c.gain.value=.048,o.connect(c),c.connect(d.gain),f.connect(g),g.connect(d),d.connect(n),f.start(),o.start(),a.push(f,g,d,o,c);const h=this._loopNoise("brown",.8),p=e.createBiquadFilter();p.type="lowpass",p.frequency.value=135;const v=e.createGain();return v.gain.value=.2,h.connect(p),p.connect(v),v.connect(n),h.start(),a.push(h,p,v),()=>this._disposeNodes(a)}_synthMidnightKonbini(n){const e=this.ctx,a=[];let t=!0,r=null;const s=e.createBiquadFilter();s.type="lowpass",s.frequency.value=260,s.connect(n),a.push(s),[{freq:60,gain:.075,type:"sine"},{freq:120,gain:.036,type:"sine"},{freq:180,gain:.014,type:"triangle"}].forEach(d=>{const o=e.createOscillator(),c=e.createGain();o.type=d.type,o.frequency.value=d.freq,c.gain.value=d.gain,o.connect(c),c.connect(s),o.start(),a.push(o,c)});const l=this._loopNoise("pink",1),m=e.createBiquadFilter();m.type="lowpass",m.frequency.value=420;const f=e.createGain();f.gain.value=.095,l.connect(m),m.connect(f),f.connect(n),l.start(),a.push(l,m,f);const g=()=>{if(!t||!this.ctx)return;const d=e.currentTime,o=[659.25,523.25,392,523.25],c=e.createBiquadFilter();c.type="lowpass",c.frequency.value=1950;const h=this._createPanner(.28);h?(c.connect(h),h.connect(n)):c.connect(n),o.forEach((p,v)=>{const w=d+v*.27,y=e.createOscillator(),x=e.createGain();y.type="sine",y.frequency.setValueAtTime(p,w),x.gain.setValueAtTime(1e-4,w),x.gain.linearRampToValueAtTime(.036,w+.015),x.gain.exponentialRampToValueAtTime(1e-4,w+.72),y.connect(x),x.connect(c),y.start(w),y.stop(w+.78)}),r=window.setTimeout(g,11500+Math.random()*9500)};return r=window.setTimeout(g,3200),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthForestBreeze(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",1.04),u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=680,u.Q.value=.7;const l=e.createGain();l.gain.value=.22;const m=e.createOscillator();m.frequency.value=.12;const f=e.createGain();f.gain.value=340,m.connect(f),f.connect(u.frequency);const g=e.createGain();g.gain.value=.09,m.connect(g),g.connect(l.gain),s.connect(u),u.connect(l),l.connect(n),s.start(),m.start(),a.push(s,u,l,m,f,g);const d=()=>{if(!t||!this.ctx)return;const o=e.currentTime,c=this._createPanner((Math.random()*2-1)*.75),h=c||n;c&&c.connect(n);const p=2400+Math.random()*900,v=Math.random()<.55?2:3;for(let w=0;w<v;w++){const y=o+w*.19,x=e.createOscillator(),S=e.createGain();x.type="sine",x.frequency.setValueAtTime(p*(1+w*.08),y),x.frequency.exponentialRampToValueAtTime(p*(1.24-w*.04),y+.08),x.frequency.exponentialRampToValueAtTime(p*.94,y+.15),S.gain.setValueAtTime(1e-4,y),S.gain.linearRampToValueAtTime(.024,y+.02),S.gain.exponentialRampToValueAtTime(1e-4,y+.16),x.connect(S),S.connect(h),x.start(y),x.stop(y+.18)}r=window.setTimeout(d,3600+Math.random()*5800)};return r=window.setTimeout(d,1400),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthVinylStudy(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",.96),u=e.createBiquadFilter();u.type="highpass",u.frequency.value=950;const l=e.createBiquadFilter();l.type="lowpass",l.frequency.value=5400;const m=e.createGain();m.gain.value=.11,s.connect(u),u.connect(l),l.connect(m),m.connect(n),s.start(),a.push(s,u,l,m);const f=this._loopNoise("brown",.72),g=e.createBiquadFilter();g.type="lowpass",g.frequency.value=95;const d=e.createGain();d.gain.value=.24,f.connect(g),g.connect(d),d.connect(n),f.start(),a.push(f,g,d);const o=()=>{if(!t||!this.ctx)return;const c=e.currentTime,h=e.createBufferSource();h.buffer=this.noiseBuffers.white;const p=e.createBiquadFilter();p.type="bandpass",p.frequency.value=2800+Math.random()*2400,p.Q.value=2;const v=e.createGain(),w=.045+Math.random()*.075;v.gain.setValueAtTime(1e-4,c),v.gain.linearRampToValueAtTime(w,c+.001),v.gain.exponentialRampToValueAtTime(1e-4,c+.006),h.connect(p),p.connect(v),v.connect(n),h.start(c,Math.random()*4,.01),r=window.setTimeout(o,140+Math.random()*680)};return o(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthTempleChime(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",.94),u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=520,u.Q.value=.65;const l=e.createGain();l.gain.value=.14,s.connect(u),u.connect(l),l.connect(n),s.start(),a.push(s,u,l);const m=[293.66,329.63,392,440,493.88,587.33],f=()=>{if(!t||!this.ctx)return;const g=e.currentTime,d=m[Math.floor(Math.random()*m.length)],o=this._createPanner((Math.random()*2-1)*.55),c=o||n;o&&o.connect(n),[{ratio:1,gain:.055,decay:3.4},{ratio:2.02,gain:.022,decay:2.1},{ratio:3.16,gain:.01,decay:1.3}].forEach(h=>{const p=e.createOscillator(),v=e.createGain();p.type="sine",p.frequency.setValueAtTime(d*h.ratio,g),v.gain.setValueAtTime(1e-4,g),v.gain.linearRampToValueAtTime(h.gain,g+.012),v.gain.exponentialRampToValueAtTime(1e-4,g+h.decay),p.connect(v),v.connect(c),p.start(g),p.stop(g+h.decay+.08)}),r=window.setTimeout(f,3200+Math.random()*5400)};return r=window.setTimeout(f,700),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthNightCatPurr(n){const e=this.ctx,a=[],t=this._loopNoise("brown",.85),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=185,r.Q.value=1.4;const s=e.createOscillator();s.type="triangle",s.frequency.value=52;const u=e.createGain();u.gain.value=.09;const l=e.createGain();l.gain.value=.28;const m=e.createOscillator();m.type="sine",m.frequency.value=25.5;const f=e.createGain();f.gain.value=.16,m.connect(f),f.connect(l.gain);const g=e.createGain();g.gain.value=.55;const d=e.createOscillator();d.type="sine",d.frequency.value=.32;const o=e.createGain();o.gain.value=.36,d.connect(o),o.connect(g.gain),t.connect(r),r.connect(l),s.connect(u),u.connect(l),l.connect(g),g.connect(n),t.start(),s.start(),m.start(),d.start();const c=this._loopNoise("pink",.96),h=e.createBiquadFilter();h.type="lowpass",h.frequency.value=780;const p=e.createGain();return p.gain.value=.09,c.connect(h),h.connect(p),p.connect(n),c.start(),a.push(t,r,s,u,l,m,f,g,d,o,c,h,p),()=>this._disposeNodes(a)}_synthDeepPinkSleep(n){const e=this.ctx,a=[],t=this._loopNoise("pink",.9),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=420,r.Q.value=.5;const s=e.createGain();s.gain.value=.28;const u=this._loopNoise("brown",.78),l=e.createBiquadFilter();l.type="lowpass",l.frequency.value=145;const m=e.createGain();m.gain.value=.34;const f=e.createGain();f.gain.value=.86;const g=e.createOscillator();g.type="sine",g.frequency.value=.065;const d=e.createGain();return d.gain.value=.11,g.connect(d),d.connect(f.gain),t.connect(r),r.connect(s),s.connect(f),u.connect(l),l.connect(m),m.connect(f),f.connect(n),t.start(),u.start(),g.start(),a.push(t,r,s,u,l,m,f,g,d),()=>this._disposeNodes(a)}_synthDistantThunder(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",.96),u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=1100;const l=e.createBiquadFilter();l.type="highpass",l.frequency.value=180;const m=e.createGain();m.gain.value=.28,s.connect(l),l.connect(u),u.connect(m),m.connect(n),s.start(),a.push(s,l,u,m);const f=()=>{if(!t||!this.ctx)return;const g=e.currentTime,d=4.2+Math.random()*2.8,o=this._createPanner((Math.random()*2-1)*.55),c=o||n;o&&o.connect(n);const h=e.createBufferSource();h.buffer=this.noiseBuffers.brown;const p=e.createBiquadFilter();p.type="lowpass",p.frequency.setValueAtTime(160,g),p.frequency.exponentialRampToValueAtTime(62,g+d),p.Q.value=1.2;const v=e.createGain(),w=.28+Math.random()*.18;v.gain.setValueAtTime(1e-4,g),v.gain.linearRampToValueAtTime(w,g+.55),v.gain.linearRampToValueAtTime(w*.65,g+1.4),v.gain.exponentialRampToValueAtTime(1e-4,g+d),h.connect(p),p.connect(v),v.connect(c),h.start(g,Math.random()*1.5,d+.1),r=window.setTimeout(f,8500+Math.random()*11e3)};return r=window.setTimeout(f,2200),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthNightCrickets(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",.92),u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=480;const l=e.createGain();l.gain.value=.14,s.connect(u),u.connect(l),l.connect(n),s.start(),a.push(s,u,l);const m=()=>{if(!t||!this.ctx)return;const f=e.currentTime,g=this._createPanner((Math.random()*2-1)*.72),d=g||n;g&&g.connect(n);const o=3850+Math.random()*480,c=3+Math.floor(Math.random()*2);for(let h=0;h<c;h++){const p=f+h*.068,v=e.createOscillator(),w=e.createGain();v.type="sine",v.frequency.setValueAtTime(o,p),w.gain.setValueAtTime(1e-4,p),w.gain.linearRampToValueAtTime(.018,p+.01),w.gain.exponentialRampToValueAtTime(1e-4,p+.052),v.connect(w),w.connect(d),v.start(p),v.stop(p+.06)}r=window.setTimeout(m,650+Math.random()*1450)};return r=window.setTimeout(m,400),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthMountainStream(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",1.06),u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=920,u.Q.value=.58;const l=e.createGain();l.gain.value=.28;const m=e.createOscillator();m.frequency.value=.24;const f=e.createGain();f.gain.value=210,m.connect(f),f.connect(u.frequency),s.connect(u),u.connect(l),l.connect(n),s.start(),m.start(),a.push(s,u,l,m,f);const g=this._loopNoise("brown",.9),d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=260;const o=e.createGain();o.gain.value=.22,g.connect(d),d.connect(o),o.connect(n),g.start(),a.push(g,d,o);const c=()=>{if(!t||!this.ctx)return;const h=e.currentTime,p=e.createOscillator(),v=e.createGain(),w=this._createPanner((Math.random()*2-1)*.65),y=580+Math.random()*680;p.type="sine",p.frequency.setValueAtTime(y,h),p.frequency.exponentialRampToValueAtTime(y*1.42,h+.045),v.gain.setValueAtTime(1e-4,h),v.gain.linearRampToValueAtTime(.022+Math.random()*.025,h+.008),v.gain.exponentialRampToValueAtTime(1e-4,h+.06),p.connect(v),w?(v.connect(w),w.connect(n)):v.connect(n),p.start(h),p.stop(h+.07),r=window.setTimeout(c,140+Math.random()*380)};return c(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthSleeperTrain(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("brown",.76),u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=145;const l=e.createGain();l.gain.value=.44,s.connect(u),u.connect(l),l.connect(n),s.start(),a.push(s,u,l);const m=this._loopNoise("pink",.9),f=e.createBiquadFilter();f.type="lowpass",f.frequency.value=340;const g=e.createGain();g.gain.value=.14,m.connect(f),f.connect(g),g.connect(n),m.start(),a.push(m,f,g);const d=(c,h)=>{if(!t||!this.ctx)return;const p=e.currentTime+c,v=e.createOscillator(),w=e.createGain(),y=e.createBiquadFilter();y.type="lowpass",y.frequency.value=210,v.type="triangle",v.frequency.setValueAtTime(110*h,p),v.frequency.exponentialRampToValueAtTime(44*h,p+.085),w.gain.setValueAtTime(1e-4,p),w.gain.linearRampToValueAtTime(.11,p+.008),w.gain.exponentialRampToValueAtTime(1e-4,p+.1),v.connect(y),y.connect(w),w.connect(n),v.start(p),v.stop(p+.12)},o=()=>{t&&(d(0,1),d(.22,.9),d(.72,.95),d(.94,.86),r=window.setTimeout(o,2150+Math.random()*180))};return o(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthSingingBowl(n){const e=this.ctx,a=[];let t=!0,r=null;const s=this._loopNoise("pink",.88),u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=260;const l=e.createGain();l.gain.value=.08,s.connect(u),u.connect(l),l.connect(n),s.start(),a.push(s,u,l);const m=[174.61,196,220,261.63],f=()=>{if(!t||!this.ctx)return;const g=e.currentTime,d=m[Math.floor(Math.random()*m.length)];[{freq:d,gain:.07,dur:7.5},{freq:d*1.004,gain:.05,dur:7.2},{freq:d*2.756,gain:.02,dur:4.8}].forEach(c=>{const h=e.createOscillator(),p=e.createGain();h.type="sine",h.frequency.setValueAtTime(c.freq,g),p.gain.setValueAtTime(1e-4,g),p.gain.linearRampToValueAtTime(c.gain,g+.55),p.gain.exponentialRampToValueAtTime(1e-4,g+c.dur),h.connect(p),p.connect(n),h.start(g),h.stop(g+c.dur+.1)}),r=window.setTimeout(f,6400+Math.random()*4200)};return f(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_disposeNodes(n){for(const e of n){try{"stop"in e&&typeof e.stop=="function"&&e.stop()}catch{}try{e.disconnect()}catch{}}}}const le={all:{label:"全部声景",color:"var(--accent)"},nature:{label:"自然天气",color:"#0F766E"},city:{label:"城市烟火",color:"#EA580C"},indoor:{label:"室内静谧",color:"#2563EB"},custom:{label:"我的收录",color:"#7C3AED"}},ue={"balcony-rain":'<path d="M4.5 9.5a3.5 3.5 0 0 1 6.7-1.2A2.8 2.8 0 1 1 13 13.5H5.5a2.5 2.5 0 0 1-1-4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.5 15.2l-1 1.8M10 15.2l-1 1.8M13.2 15.2l-1 1.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"breakfast-steam":'<path d="M4 9.5h8.5v3.2a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 12.7V9.5Z" stroke="currentColor" stroke-width="1.45"/><path d="M12.5 10.5h1.5a1.5 1.5 0 0 1 0 3h-1.5" stroke="currentColor" stroke-width="1.45"/><path d="M6.8 6.8c0-1 .8-1.4.8-2.4M10 6.8c0-1 .8-1.4.8-2.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',"late-subway":'<rect x="4.5" y="3.5" width="9" height="10" rx="2" stroke="currentColor" stroke-width="1.45"/><path d="M4.5 8.5h9M7 11.2h.1M11 11.2h.1M6.5 13.5L5 16M11.5 13.5L13 16" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"afternoon-fan":'<circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="M9 3.6c1.5 1.2 1.8 3 0 5.4M14.2 9c-1.2 1.5-3 1.8-5.2 0M9 14.4c-1.5-1.2-1.8-3 0-5.4M3.8 9c1.2-1.5 3-1.8 5.2 0" stroke="currentColor" stroke-width="1.2"/>',"winter-hearth":'<path d="M9.4 3.2c.5 2.4-2.2 3.6-2.2 6.2 0 1.4 1 2.4 2.2 2.4s2.2-1 2.2-2.4c0-.8-.3-1.5-.8-2.1 1.8 1 2.8 2.6 2.8 4.4A4.6 4.6 0 0 1 9 16.3a4.6 4.6 0 0 1-4.6-4.6c0-3.2 2.6-5.2 5-8.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',"library-clock":'<circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.45"/><path d="M9 5.8V9l2.4 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',"dusk-river":'<path d="M2.8 7.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3M2.8 11.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"midnight-konbini":'<path d="M3.5 7.2h11v7.3h-11V7.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M3 7.2l1.2-3h9.6l1.2 3M7.2 14.5v-4.2h3.6v4.2" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',"forest-breeze":'<path d="M9 3L4.5 10.5h9L9 3Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5L5.2 13.5h7.6L9 7.5ZM9 13.5V16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',"vinyl-study":'<circle cx="9" cy="9" r="6.2" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="9" r="2.2" stroke="currentColor" stroke-width="1.3"/><circle cx="9" cy="9" r="0.6" fill="currentColor"/>',"temple-chime":'<path d="M9 2.5v2.2M5.2 10.5C5.2 7.2 6.8 5 9 5s3.8 2.2 3.8 5.5H5.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 10.5v3.8M7.5 14.3h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',"night-cat-purr":'<path d="M4.5 7.5L5.8 3.8l2.5 2.2h1.4l2.5-2.2 1.3 3.7a4.6 4.6 0 1 1-9 0Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><circle cx="7.4" cy="9.4" r="0.7" fill="currentColor"/><circle cx="10.6" cy="9.4" r="0.7" fill="currentColor"/>',"deep-pink-sleep":'<path d="M12.8 10.8A4.8 4.8 0 0 1 7.2 5.2a5.2 5.2 0 1 0 5.6 5.6Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M12.5 4.2v1.8M11.6 5.1h1.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',"distant-thunder":'<path d="M4.5 9.2a3.3 3.3 0 0 1 6.4-1A2.6 2.6 0 1 1 12.6 13H5.5a2.3 2.3 0 0 1-1-3.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.6 10.6L8 13.5h1.9l-1.1 2.7" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',"night-crickets":'<ellipse cx="9" cy="10" rx="2.6" ry="3.8" stroke="currentColor" stroke-width="1.35"/><path d="M7.6 6.8L5.8 4.2M10.4 6.8l1.8-2.6M6.4 9.5L4 8.5M11.6 9.5l2.4-1M6.6 12L4.2 13.8M11.4 12l2.4 1.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',"mountain-stream":'<path d="M3 6.5c2 0 2.2 2 4.2 2s2.2-2 4.2-2 2.2 1.8 3.6 1.8M3 10.8c2 0 2.2 2 4.2 2s2.2-2 4.2-2 2.2 1.8 3.6 1.8M5 14.5h8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',"sleeper-train":'<rect x="3.5" y="4.5" width="11" height="8.2" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 9h11M6.2 6.8h2M9.8 6.8h2M5.5 14.8l1.2-2.1M12.5 14.8l-1.2-2.1M3.8 14.8h10.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',"singing-bowl":'<path d="M3.6 8.2h10.8c0 3.6-2.2 6.2-5.4 6.2S3.6 11.8 3.6 8.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.4 15.6h5.2M11.5 5.6l3-2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',custom:'<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.45"/><circle cx="9" cy="9" r="1.8" fill="currentColor"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>'},te=[{id:"balcony-rain",name:"阳台雨打铁皮",shortName:"阳台雨声",category:"nature",location:"梧桐老巷 · 四楼东晒台",timeOfDay:"21:40",weather:"微雨傍晚",story:"雨点落上防盗网顶的镀锌铁皮，密密匝匝又带着金属的温柔回响，让人只想倒一杯热茶留在屋檐下。",mapX:152,mapY:162,defaultVolume:.66,defaultPan:-.25,isCustom:!1},{id:"breakfast-steam",name:"早餐店蒸汽与杯盏",shortName:"早餐蒸汽",category:"city",location:"早市路口 · 阿婆豆浆铺",timeOfDay:"06:35",weather:"清晨薄雾",story:"竹笼屉掀起一团温热白雾，热豆浆冲进青花瓷碗，汤匙轻碰碗沿，是一整座旧城刚刚醒来的声音。",mapX:192,mapY:294,defaultVolume:.58,defaultPan:-.15,isCustom:!1},{id:"late-subway",name:"深夜末班地铁过弯",shortName:"末班地铁",category:"city",location:"一号线 · 高架弯道",timeOfDay:"23:48",weather:"深夜微风",story:"空荡的车厢轻轻摇晃，铁轨接缝传来稳稳的“咔哒、咔哒”，窗外掠过稀疏的路灯，心里反而踏实下来。",mapX:468,mapY:74,defaultVolume:.6,defaultPan:0,isCustom:!1},{id:"afternoon-fan",name:"午后老式风扇与蝉鸣",shortName:"老风扇蝉鸣",category:"indoor",location:"槐荫小园 · 老树屋檐",timeOfDay:"14:20",weather:"晴朗午后",story:"墨绿色摇头电扇慢悠悠地送来一阵又一阵风，窗外高枝上的蝉鸣隔着纱窗变得很轻，时光像被拉长了半拍。",mapX:446,mapY:256,defaultVolume:.56,defaultPan:.1,isCustom:!1},{id:"winter-hearth",name:"冬夜炉火噼啪",shortName:"冬夜炉火",category:"indoor",location:"青砖旧院 · 西厢暖炉",timeOfDay:"22:15",weather:"寒夜室内",story:"干透的松木在炉膛里偶尔爆出清脆的一星噼啪，火光贴着青砖墙晃动，把窗外的冷风隔在门外。",mapX:814,mapY:184,defaultVolume:.55,defaultPan:.3,isCustom:!1},{id:"library-clock",name:"图书馆翻书与旧钟",shortName:"旧馆钟摆",category:"indoor",location:"南岸旧书馆 · 二楼阅览室",timeOfDay:"16:05",weather:"静谧室内",story:"斜阳落在长木桌上，墙角老座钟以每秒一次的沉稳木质滴答守着安静，偶尔有人轻轻翻过一页纸。",mapX:654,mapY:188,defaultVolume:.52,defaultPan:.2,isCustom:!1},{id:"dusk-river",name:"黄昏江边微浪",shortName:"黄昏江浪",category:"nature",location:"清溪江岸 · 石阶渡口",timeOfDay:"18:30",weather:"市井黄昏",story:"晚霞沉入江面，微浪一排排漫过潮湿的石阶又退去，风里带着淡淡的水汽与远岸归船的余波。",mapX:266,mapY:448,defaultVolume:.58,defaultPan:-.2,isCustom:!1},{id:"midnight-konbini",name:"凌晨便利店微鸣",shortName:"凌晨便利店",category:"city",location:"十字街角 · 24H 便利店",timeOfDay:"02:15",weather:"凌晨微凉",story:"冰柜压缩机发出低沉温暖的嗡鸣，关东煮冒着细微热气，自动门偶尔轻响一声柔和风铃，迎进一位夜归人。",mapX:744,mapY:360,defaultVolume:.54,defaultPan:.25,isCustom:!1},{id:"forest-breeze",name:"槐荫林间晨风鸟鸣",shortName:"林间晨风",category:"nature",location:"槐荫小园 · 东侧林荫道",timeOfDay:"07:15",weather:"清晨微风",story:"晨风穿过浓密槐树冠沙沙作响，高枝上偶尔传来两声清亮柔和的画眉远鸣，像把整片森林搬进书桌旁。",mapX:522,mapY:312,defaultVolume:.54,defaultPan:-.1,isCustom:!1},{id:"vinyl-study",name:"旧书店黑胶底噪与雨窗",shortName:"黑胶底噪",category:"indoor",location:"旧书馆地下 · 唱片试听角",timeOfDay:"20:10",weather:"微雨室内",story:"唱针轻落黑胶沟槽，柔和的模拟炒豆声与温暖低频底噪交织，让人一秒沉入深度阅读与写作的心流。",mapX:604,mapY:404,defaultVolume:.5,defaultPan:0,isCustom:!1},{id:"temple-chime",name:"古寺檐下铜铃与远风",shortName:"檐下铜铃",category:"nature",location:"北巷古刹 · 银杏飞檐",timeOfDay:"08:20",weather:"晴朗微风",story:"晨风拂过老飞檐，青铜风铃发出清越绵长的泛音，余韵在静谧院落里缓缓散开，心也跟着沉静下来。",mapX:368,mapY:158,defaultVolume:.52,defaultPan:-.18,isCustom:!1},{id:"night-cat-purr",name:"窗台橘猫呼噜与轻雨",shortName:"橘猫呼噜",category:"indoor",location:"老巷阁楼 · 暖灯飘窗",timeOfDay:"23:05",weather:"暖灯室内",story:"蜷在毛毯上的大橘发出均匀温热的低频呼噜声，一呼一吸像一只微型白噪音发动机，把焦虑悄悄抚平。",mapX:254,mapY:196,defaultVolume:.62,defaultPan:.12,isCustom:!1},{id:"deep-pink-sleep",name:"深夜柔雾粉噪（助眠底噪）",shortName:"柔雾粉噪",category:"indoor",location:"梧桐老巷 · 阁楼卧室",timeOfDay:"00:30",weather:"静谧深夜",story:"滤去所有刺耳高频的丝绒般低频粉红噪与棕噪，随极慢的呼吸节律微微起伏，像盖上一床温软厚被。",mapX:98,mapY:224,defaultVolume:.58,defaultPan:0,isCustom:!1},{id:"distant-thunder",name:"远雷闷响与深宵雨幕",shortName:"远雷深雨",category:"nature",location:"梧桐南坡 · 廊檐听雨",timeOfDay:"01:15",weather:"夜雨远雷",story:"绵密的夜雨落在窗外瓦片上，极远处的云层偶尔滚过一声低沉闷雷，反倒衬得屋里格外安稳好眠。",mapX:92,mapY:364,defaultVolume:.62,defaultPan:-.15,isCustom:!1},{id:"night-crickets",name:"仲夏竹院虫鸣与晚风",shortName:"竹院虫鸣",category:"nature",location:"槐荫小园 · 东隅竹亭",timeOfDay:"22:45",weather:"夏夜微凉",story:"晚风吹过青竹林，草丛里的蟋蟀此起彼伏地轻声吟唱，是记忆里外婆家凉席上最让人犯困的夏夜。",mapX:432,mapY:344,defaultVolume:.52,defaultPan:.14,isCustom:!1},{id:"mountain-stream",name:"溪谷潺潺流水",shortName:"溪谷流水",category:"nature",location:"清溪江岸 · 卵石浅滩",timeOfDay:"17:50",weather:"山间清风",story:"清凉溪水漫过圆润卵石，细碎的水花与低沉的水流交织成绵延不断的自然白噪音，洗去一整天疲惫。",mapX:504,mapY:472,defaultVolume:.56,defaultPan:-.1,isCustom:!1},{id:"sleeper-train",name:"绿皮卧铺夜行车厢",shortName:"夜行卧铺",category:"city",location:"一号线东段 · 夜行铁道",timeOfDay:"01:40",weather:"深夜远行",story:"熄灯后的软卧车厢轻轻摇晃，铁轨传来比地铁更舒缓低沉的“哐当、哐当”，伴着微弱风声一夜好梦。",mapX:774,mapY:88,defaultVolume:.6,defaultPan:0,isCustom:!1},{id:"singing-bowl",name:"颂钵泛音与冥想呼吸",shortName:"颂钵冥想",category:"indoor",location:"青砖旧院 · 静室茶席",timeOfDay:"22:55",weather:"安神夜色",story:"木槌轻叩手工铜钵，温暖绵长的低频泛音在静室里缓缓荡漾，让紧绷的思绪慢慢松弛、沉入睡眠。",mapX:858,mapY:292,defaultVolume:.52,defaultPan:.08,isCustom:!1}],G=[{id:"deep-sleep-thunder",name:"雷雨深睡舱",tag:"助眠小憩",desc:"远雷深雨 · 柔雾粉噪 · 冬夜炉火",mix:{"distant-thunder":.66,"deep-pink-sleep":.48,"winter-hearth":.24},pans:{"distant-thunder":-.2,"deep-pink-sleep":0,"winter-hearth":.28}},{id:"sleeper-night-trip",name:"夜行卧铺入梦",tag:"助眠小憩",desc:"夜行卧铺 · 阳台雨声 · 柔雾粉噪",mix:{"sleeper-train":.64,"balcony-rain":.42,"deep-pink-sleep":.34},pans:{"sleeper-train":0,"balcony-rain":-.3,"deep-pink-sleep":.15}},{id:"cozy-cat-sleep",name:"暖被窝轻眠",tag:"助眠小憩",desc:"橘猫呼噜 · 柔雾粉噪 · 远雷深雨",mix:{"night-cat-purr":.64,"deep-pink-sleep":.46,"distant-thunder":.34},pans:{"night-cat-purr":.18,"deep-pink-sleep":0,"distant-thunder":-.3}},{id:"bowl-meditation-sleep",name:"颂钵冥想助眠",tag:"助眠小憩",desc:"颂钵冥想 · 柔雾粉噪 · 檐下铜铃",mix:{"singing-bowl":.58,"deep-pink-sleep":.44,"temple-chime":.24},pans:{"singing-bowl":0,"deep-pink-sleep":0,"temple-chime":-.25}},{id:"summer-night-courtyard",name:"夏夜竹院虫鸣",tag:"助眠小憩",desc:"竹院虫鸣 · 溪谷流水 · 老风扇蝉鸣",mix:{"night-crickets":.58,"mountain-stream":.46,"afternoon-fan":.24},pans:{"night-crickets":.25,"mountain-stream":-.25,"afternoon-fan":.1}},{id:"cat-nap-rain",name:"猫窝冬眠",tag:"助眠小憩",desc:"橘猫呼噜 · 阳台雨声 · 冬夜炉火",mix:{"night-cat-purr":.66,"balcony-rain":.46,"winter-hearth":.34},pans:{"night-cat-purr":.15,"balcony-rain":-.35,"winter-hearth":.25}},{id:"afternoon-drift",name:"午后发呆",tag:"助眠小憩",desc:"老风扇蝉鸣 · 黄昏江浪 · 翻书旧钟",mix:{"afternoon-fan":.56,"dusk-river":.52,"library-clock":.3}},{id:"rainy-writing",name:"雨夜写稿",tag:"深度专注",desc:"阳台雨声 · 旧馆钟摆 · 微弱炉火",mix:{"balcony-rain":.68,"library-clock":.44,"winter-hearth":.28},pans:{"balcony-rain":-.35,"library-clock":.3,"winter-hearth":.15}},{id:"vinyl-deep-work",name:"黑胶自习室",tag:"深度专注",desc:"黑胶底噪 · 旧馆钟摆 · 屋檐细雨",mix:{"vinyl-study":.62,"library-clock":.42,"balcony-rain":.32},pans:{"vinyl-study":0,"library-clock":.35,"balcony-rain":-.4}},{id:"stream-reading",name:"溪畔静心阅读",tag:"深度专注",desc:"溪谷流水 · 旧馆钟摆 · 林间晨风",mix:{"mountain-stream":.58,"library-clock":.42,"forest-breeze":.32},pans:{"mountain-stream":-.28,"library-clock":.3,"forest-breeze":.12}},{id:"night-train-coding",name:"深夜铁道心流",tag:"深度专注",desc:"夜行卧铺 · 黑胶底噪 · 远雷深雨",mix:{"sleeper-train":.56,"vinyl-study":.48,"distant-thunder":.3},pans:{"sleeper-train":0,"vinyl-study":.22,"distant-thunder":-.32}},{id:"temple-zen",name:"古寺禅茶",tag:"自然放空",desc:"檐下铜铃 · 林间晨风 · 清溪江浪",mix:{"temple-chime":.56,"forest-breeze":.52,"dusk-river":.3},pans:{"temple-chime":-.25,"forest-breeze":.25,"dusk-river":0}},{id:"bamboo-temple-rain",name:"听雨竹林禅意",tag:"自然放空",desc:"远雷深雨 · 竹院虫鸣 · 颂钵冥想 · 溪谷流水",mix:{"distant-thunder":.54,"night-crickets":.42,"singing-bowl":.34,"mountain-stream":.32},pans:{"distant-thunder":-.25,"night-crickets":.3,"singing-bowl":0,"mountain-stream":-.15}},{id:"forest-breath",name:"森林深呼吸",tag:"自然放空",desc:"林间晨风 · 黄昏江浪 · 溪谷流水",mix:{"forest-breeze":.64,"dusk-river":.44,"mountain-stream":.36}},{id:"sunday-morning",name:"周日赖床",tag:"独处疗愈",desc:"早市蒸汽 · 林间晨风 · 屋檐细雨",mix:{"breakfast-steam":.56,"forest-breeze":.42,"balcony-rain":.24}},{id:"midnight-commute",name:"深夜赶路",tag:"独处疗愈",desc:"末班地铁 · 24H便利店 · 夜江微浪",mix:{"late-subway":.62,"midnight-konbini":.48,"dusk-river":.22}}];function de(i,n){const e=31.236+(560-n)/560*.018,a=121.472+i/960*.026,t=r=>{const s=Math.floor(r),u=(r-s)*60,l=Math.floor(u),m=Math.floor((u-l)*60);return`${s}°${String(l).padStart(2,"0")}′${String(m).padStart(2,"0")}″`};return`${t(e)}N · ${t(a)}E`}function A(i,n="info"){const e=document.getElementById("toast-container");if(!e)return;const a=document.createElement("div");a.className=`toast toast-${n}`,a.textContent=i,e.appendChild(a),window.setTimeout(()=>{a.classList.add("is-leaving"),window.setTimeout(()=>a.remove(),220)},2600)}const Ie="LivingSoundscapeAudioDB",Oe=1,J="audio_blobs";function ye(){return new Promise((i,n)=>{if(!("indexedDB"in window)){n(new Error("当前浏览器不支持 IndexedDB"));return}const e=indexedDB.open(Ie,Oe);e.onupgradeneeded=()=>{const a=e.result;a.objectStoreNames.contains(J)||a.createObjectStore(J,{keyPath:"id"})},e.onsuccess=()=>i(e.result),e.onerror=()=>n(e.error)})}async function ze(i,n){const e=await ye();await new Promise((a,t)=>{const r=e.transaction(J,"readwrite");r.objectStore(J).put({id:i,blob:n,savedAt:Date.now()}),r.oncomplete=()=>a(),r.onerror=()=>t(r.error)})}async function je(i){try{const n=await ye();return await new Promise((e,a)=>{const r=n.transaction(J,"readonly").objectStore(J).get(i);r.onsuccess=()=>{const s=r.result;e(s?.blob??null)},r.onerror=()=>a(r.error)})}catch{return null}}async function He(i){try{const n=await ye();await new Promise((e,a)=>{const t=n.transaction(J,"readwrite");t.objectStore(J).delete(i),t.oncomplete=()=>e(),t.onerror=()=>a(t.error)})}catch{}}const Ae="living_soundscape_v2",We="living_soundscape_recipes_v1";function fe(){return new Date().toISOString().slice(0,10)}class Ue{engine=new De;theme="light";masterVolume=.8;warmth=0;reverb=.18;focusDate=fe();focusMinutesToday=0;isMuted=!1;vizMode="wave";customTracks=[];savedRecipes=[];trackStates=new Map;soloTrackId=null;activePresetId=null;selectedMapTrackId=null;timer={mode:"focus",totalSeconds:0,remainingSeconds:0,running:!1,fading:!1};timerInterval=null;timerElapsedSec=0;listeners=new Set;constructor(){this._hydratePersisted(),this._initTrackStates()}subscribe(n){return this.listeners.add(n),()=>this.listeners.delete(n)}emit(){this.listeners.forEach(n=>n())}getAllTracks(){return[...te,...this.customTracks]}getTrackById(n){return this.getAllTracks().find(e=>e.id===n)}getTrackState(n){const e=this.trackStates.get(n);if(e)return e;const a=this.getTrackById(n),t={active:!1,volume:a?.defaultVolume??.6,pan:a?.defaultPan??0};return this.trackStates.set(n,t),t}getActiveTracks(){return this.getAllTracks().filter(n=>this.getTrackState(n.id).active)}async initAsync(){this.applyTheme(this.theme,!1),this.engine.setMasterVolume(this.masterVolume),this.engine.setWarmth(this.warmth),this.engine.setReverb(this.reverb);for(const n of this.customTracks){const e=await je(n.id);e&&this.engine.registerCustomAudio(n.id,e)}this.emit()}applyTheme(n,e=!0){this.theme=n,document.documentElement.dataset.theme=n,this._persist(),e&&A(n==="dark"?"已切换至夜幕声场室暗色模式":"已切换至晨雾声学馆亮色模式"),this.emit()}setVizMode(n){this.vizMode=n,this.emit()}async toggleTrack(n){const e=this.getTrackState(n),a=!e.active;a&&this.soloTrackId&&this.soloTrackId!==n&&(this.soloTrackId=null),await this.setTrackVolume(n,a?Math.max(.25,e.volume):e.volume,a)}async setTrackVolume(n,e,a){const t=this.getTrackState(n),r=Math.max(0,Math.min(1,e)),s=a!==void 0?a:r>.01;t.volume=r>.01?r:t.volume,t.active=s,this.activePresetId=null;try{await this.engine.setTrackState(n,s,t.volume,t.pan)}catch(u){t.active=!1,A(u instanceof Error?u.message:"音频启动失败，请重试","error")}this.emit()}setTrackPan(n,e){const a=this.getTrackState(n);a.pan=Math.max(-1,Math.min(1,e)),this.engine.setTrackPan(n,a.pan),this.emit()}async toggleSolo(n){if(this.soloTrackId===n){this.soloTrackId=null;for(const e of this.getAllTracks()){const a=this.getTrackState(e.id);await this.engine.setTrackState(e.id,a.active,a.volume,a.pan)}A("已退出独奏模式")}else{this.soloTrackId=n;const e=this.getTrackState(n);e.active=!0;for(const t of this.getAllTracks()){const r=this.getTrackState(t.id),s=t.id===n;await this.engine.setTrackState(t.id,s,r.volume,r.pan)}const a=this.getTrackById(n);A(`正在独奏试听：${a?.name??n}`)}this.emit()}setMasterVolume(n){this.masterVolume=Math.max(0,Math.min(1,n)),this.engine.setMasterVolume(this.masterVolume),this._persist(),this.emit()}setWarmth(n){this.warmth=Math.max(0,Math.min(1,n)),this.engine.setWarmth(this.warmth),this._persist(),this.emit()}setReverb(n){this.reverb=Math.max(0,Math.min(1,n)),this.engine.setReverb(this.reverb),this._persist(),this.emit()}async applyRandomInspirationMix(){const n=te.filter(f=>f.category==="nature"),e=te.filter(f=>f.category==="indoor"),a=te.filter(f=>f.category==="city"),t=f=>f[Math.floor(Math.random()*f.length)],r=[t(n),t(e),t(a)],s=[.62,.48,.34],u=[-.32,.28,0],l={},m={};r.forEach((f,g)=>{l[f.id]=s[g],m[f.id]=u[g]}),await this.applyRecipe({id:`random-${Date.now()}`,name:"随机灵感声景",tag:"灵感混音",desc:r.map(f=>f.shortName).join(" · "),mix:l,pans:m}),this.activePresetId=null,this.selectedMapTrackId=r[0].id,this.emit(),A(`🎲 随机灵感已启声：${r.map(f=>f.shortName).join(" + ")}`,"success")}async toggleMuteOrStartDefault(){if(this.getActiveTracks().length===0){await this.applyRecipe(G[0]),A(`已一键启动默认声景「${G[0].name}」`,"success");return}this.isMuted=!this.isMuted,this.engine.setMuted(this.isMuted),A(this.isMuted?"主输出已静音":"已恢复声景输出"),this.emit()}clearAllTracks(){this.soloTrackId=null,this.activePresetId=null,this.engine.stopAll(),this.trackStates.forEach(n=>{n.active=!1}),this.emit()}async applyRecipe(n){this.soloTrackId=null,this.isMuted=!1,this.engine.setMuted(!1);const e=new Set(Object.keys(n.mix));for(const a of this.getAllTracks()){const t=this.getTrackState(a.id);e.has(a.id)?(t.active=!0,t.volume=n.mix[a.id],n.pans&&typeof n.pans[a.id]=="number"&&(t.pan=n.pans[a.id]),await this.engine.setTrackState(a.id,!0,t.volume,t.pan)):t.active&&(t.active=!1,this.engine.stopTrack(a.id))}this.activePresetId=n.id,this.emit()}saveCurrentMixAsRecipe(n,e="个人配方"){const a=this.getActiveTracks();if(a.length===0)return A("请先开启至少 1 条声轨再保存配方","error"),null;const t={},r={};a.forEach(u=>{const l=this.getTrackState(u.id);t[u.id]=Math.round(l.volume*100)/100,r[u.id]=Math.round(l.pan*100)/100});const s={id:`user-recipe-${Date.now()}`,name:n.trim(),tag:e.trim()||"个人配方",desc:a.map(u=>u.shortName).slice(0,4).join(" · "),isCustom:!0,mix:t,pans:r};return this.savedRecipes.unshift(s),this.activePresetId=s.id,this._persist(),this.emit(),A(`已保存专属配方「${s.name}」`,"success"),s}deleteSavedRecipe(n){this.savedRecipes=this.savedRecipes.filter(e=>e.id!==n),this.activePresetId===n&&(this.activePresetId=null),this._persist(),this.emit(),A("已删除该专属配方")}async addCustomTrack(n,e){const a=`custom-${Date.now()}`,t={...n,id:a,category:"custom",defaultVolume:.72,defaultPan:0,isCustom:!0,createdAt:new Date().toISOString(),mimeType:e.type||"audio/webm"};await ze(a,e),this.engine.registerCustomAudio(a,e),this.customTracks.unshift(t),this.trackStates.set(a,{active:!0,volume:.72,pan:0}),this._persist();try{await this.engine.setTrackState(a,!0,.72,0)}catch{A("录音已保存至地图，点击地标即可尝试播放")}return this.selectedMapTrackId=a,this.emit(),t}async removeCustomTrack(n){this.engine.removeCustomTrack(n),this.customTracks=this.customTracks.filter(e=>e.id!==n),this.trackStates.delete(n),this.selectedMapTrackId===n&&(this.selectedMapTrackId=null),await He(n),this._persist(),this.emit(),A("已移除该自定义声景地标")}encodeCurrentMixParam(){return this.getActiveTracks().map(e=>`${e.id}:${Math.round(this.getTrackState(e.id).volume*100)}`).join(",")}async applyMixFromParam(n){const e=n.split(",").map(t=>t.split(":")).filter(([t,r])=>t&&!Number.isNaN(Number(r)));if(e.length===0)return!1;const a={};for(const[t,r]of e)this.getTrackById(t)&&(a[t]=Math.max(.05,Math.min(1,Number(r)/100)));return Object.keys(a).length===0?!1:(await this.applyRecipe({id:"shared-mix",name:"好友分享的声景配方",tag:"分享导入",desc:"",mix:a}),!0)}startTimer(n,e="focus"){this.cancelTimer(!1);const a=Math.max(60,Math.round(n*60));if(this.timer={mode:e,totalSeconds:a,remainingSeconds:a,running:!0,fading:!1},this.getActiveTracks().length===0){const t=e==="sleep"?G.find(r=>r.tag==="助眠小憩")||G[0]:G.find(r=>r.tag==="深度专注")||G[0];this.applyRecipe(t)}this.timerElapsedSec=0,this.timerInterval=window.setInterval(()=>{if(this.timer.running){if(this.timer.remainingSeconds=Math.max(0,this.timer.remainingSeconds-1),this.timerElapsedSec+=1,this.timerElapsedSec%60===0){const t=fe();this.focusDate!==t&&(this.focusDate=t,this.focusMinutesToday=0),this.focusMinutesToday+=1,this._persist()}this.timer.remainingSeconds===7&&!this.timer.fading&&(this.timer.fading=!0,this.engine.fadeOutAndStop(6.5,()=>{this.trackStates.forEach(t=>{t.active=!1}),this.activePresetId=null,this.timer.running=!1,this.timer.fading=!1,this.timer.remainingSeconds=0,this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),A(e==="sleep"?"助眠声景已温柔淡出，晚安 🌙":"专注计时完成，声景已柔和收尾 ✨","success"),this.emit()})),this.timer.remainingSeconds===0&&!this.timer.fading&&this.cancelTimer(!1),this.emit()}},1e3),A(`已开启 ${n} 分钟${e==="sleep"?"助眠渐隐":"番茄专注"}定时`,"success"),this.emit()}cancelTimer(n=!0){this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.timer={...this.timer,running:!1,fading:!1,remainingSeconds:0,totalSeconds:0},n&&A("已停止定时"),this.emit()}exportBackupJson(){return JSON.stringify({app:"living-soundscape-map",version:2,exportedAt:new Date().toISOString(),data:{theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,reverb:this.reverb,savedRecipes:this.savedRecipes}},null,2)}importBackupJson(n){const e=JSON.parse(n),a=e.data??e;if(!a||typeof a!="object")throw new Error("备份格式不正确");Array.isArray(a.savedRecipes)&&(this.savedRecipes=a.savedRecipes),(a.theme==="light"||a.theme==="dark")&&this.applyTheme(a.theme,!1),typeof a.masterVolume=="number"&&this.setMasterVolume(a.masterVolume),typeof a.warmth=="number"&&this.setWarmth(a.warmth),typeof a.reverb=="number"&&this.setReverb(a.reverb),this._persist(),this.emit()}_initTrackStates(){for(const n of this.getAllTracks())this.trackStates.has(n.id)||this.trackStates.set(n.id,{active:!1,volume:n.defaultVolume,pan:n.defaultPan})}_hydratePersisted(){try{const n=localStorage.getItem(Ae);if(n){const a=JSON.parse(n);this.theme=a.theme==="dark"?"dark":"light",this.masterVolume=typeof a.masterVolume=="number"?a.masterVolume:.8,this.warmth=typeof a.warmth=="number"?a.warmth:0,this.reverb=typeof a.reverb=="number"?a.reverb:.18;const t=fe();a.focusDate===t&&typeof a.focusMinutesToday=="number"&&(this.focusDate=t,this.focusMinutesToday=a.focusMinutesToday),this.savedRecipes=Array.isArray(a.savedRecipes)?a.savedRecipes:[],this.customTracks=Array.isArray(a.customTracks)?a.customTracks:[];return}const e=localStorage.getItem(We);if(e){const a=JSON.parse(e);Array.isArray(a)&&(this.savedRecipes=a.map(t=>({...t,tag:t.tag||"个人配方",isCustom:!0})))}}catch{}}_persist(){const n={theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,reverb:this.reverb,focusDate:this.focusDate,focusMinutesToday:this.focusMinutesToday,savedRecipes:this.savedRecipes,customTracks:this.customTracks};try{localStorage.setItem(Ae,JSON.stringify(n))}catch{}}}const b=new Ue;function Ye(i){const n=Math.floor(i/60),e=i%60;return`${String(n).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function Xe(i){i.innerHTML=`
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
  `;const n=i.querySelector("#dock-play-btn"),e=i.querySelector("#dock-play-icon"),a=i.querySelector("#dock-led"),t=i.querySelector("#dock-title"),r=i.querySelector("#dock-active-pills"),s=i.querySelector("#dock-vol-slider"),u=i.querySelector("#dock-vol-readout"),l=i.querySelector("#dock-mobile-vol-btn"),m=i.querySelector("#dock-mobile-vol-sheet"),f=i.querySelector("#dock-mobile-vol-slider"),g=i.querySelector("#dock-mobile-vol-readout"),d=i.querySelector("#dock-timer-pill"),o=i.querySelector("#dock-timer-text"),c=i.querySelector("#dock-mixer-btn"),h=i.querySelector("#dock-clear-btn");n.addEventListener("click",()=>{b.toggleMuteOrStartDefault()}),s.addEventListener("input",()=>{b.setMasterVolume(Number(s.value)/100)}),f.addEventListener("input",()=>{b.setMasterVolume(Number(f.value)/100)}),l.addEventListener("click",()=>{m.hidden=!m.hidden,l.classList.toggle("is-active",!m.hidden)}),d.addEventListener("click",()=>N("focus")),c.addEventListener("click",()=>N("mixer")),h.addEventListener("click",()=>b.clearAllTracks());const p=()=>{const v=b.getActiveTracks(),w=v.length>0&&!b.isMuted;a.classList.toggle("is-live",w),n.classList.toggle("is-live",w),e.textContent=w?"❚❚":"▶",v.length===0?(t.textContent="声场待机中",r.textContent="点选地图地标、场景配方或按 Space 一键启声"):b.isMuted?(t.textContent=`已静音 · ${v.length} 轨待命`,r.textContent=v.map(x=>x.shortName).join(" · ")):(t.textContent=`正在混音 · ${v.length} 轨运行`,r.textContent=v.map(x=>x.shortName).join(" · "));const y=Math.round(b.masterVolume*100);document.activeElement!==s&&(s.value=String(y)),u.textContent=`${y}%`,document.activeElement!==f&&(f.value=String(y)),g.textContent=`${y}%`,h.disabled=v.length===0,b.timer.running?(d.hidden=!1,o.textContent=b.timer.fading?"淡出中…":Ye(b.timer.remainingSeconds)):d.hidden=!0};return p(),b.subscribe(p)}function W(i,n,e,a,t,r){const s=Math.min(r,a/2,t/2);i.beginPath(),i.moveTo(n+s,e),i.arcTo(n+a,e,n+a,e+t,s),i.arcTo(n+a,e+t,n,e+t,s),i.arcTo(n,e+t,n,e,s),i.arcTo(n,e,n+a,e,s),i.closePath()}function ve(i,n,e,a=3){const t=Array.from(String(n||"")),r=[];let s="";for(const u of t){const l=s+u;if(i.measureText(l).width>e&&s){if(r.push(s),s=u,r.length>=a)break}else s=l}return s&&r.length<a&&r.push(s),r}function Qe(i){const a=document.createElement("canvas");a.width=900,a.height=1200;const t=a.getContext("2d"),r=i.theme==="dark",s=r?{bg1:"#0B1117",bg2:"#102029",card:"#131B24",cardSub:"#1B2633",ink:"#F1F5F9",muted:"#94A3B8",accent:"#2DD4BF",accentSoft:"rgba(45, 212, 191, 0.15)",live:"#FB923C",border:"rgba(255, 255, 255, 0.1)"}:{bg1:"#E6F5F3",bg2:"#EEF4FA",card:"#FFFFFF",cardSub:"#F4F7FA",ink:"#0F172A",muted:"#64748B",accent:"#0F766E",accentSoft:"#E6F7F5",live:"#EA580C",border:"#E2E8F0"},u=t.createLinearGradient(0,0,900,1200);u.addColorStop(0,s.bg1),u.addColorStop(1,s.bg2),t.fillStyle=u,t.fillRect(0,0,900,1200),t.save(),t.shadowColor=r?"rgba(0,0,0,0.5)":"rgba(15,23,42,0.10)",t.shadowBlur=36,t.shadowOffsetY=12,W(t,44,44,812,1112,30),t.fillStyle=s.card,t.fill(),t.restore(),W(t,84,84,240,40,20),t.fillStyle=s.accent,t.fill(),t.fillStyle=r?"#062825":"#FFFFFF",t.font='700 18px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText("🎧 角落留声机 · 声景明信片",102,110),t.fillStyle=s.muted,t.font='600 18px "JetBrains Mono", monospace',t.textAlign="right",t.fillText(i.coords,816,110),t.textAlign="left",W(t,84,152,732,310,22),t.fillStyle="#0D1720",t.fill();const l=46,m=672/l,f=i.title.split("").reduce((o,c)=>o+c.charCodeAt(0),0);for(let o=0;o<l;o++){const c=Math.sin(o/l*Math.PI)*(.35+.65*Math.abs(Math.sin(o*.42+f*.07)*Math.cos(o*.19))),h=Math.max(14,c*180),p=114+o*m,v=152+(310-h)/2;t.fillStyle=o%7===0?s.live:"#2DD4BF",W(t,p,v,Math.max(4,m-6),h,4),t.fill()}W(t,106,406,178,34,17),t.fillStyle="rgba(255,255,255,0.14)",t.fill(),t.fillStyle="#E2E8F0",t.font='700 16px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(`✦ ${i.badge}`,124,429),t.fillStyle=s.ink,t.font='800 38px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(ve(t,i.title,732,1)[0]||i.title,84,530),t.fillStyle=s.muted,t.font='600 22px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(ve(t,i.subtitle,732,1)[0]||i.subtitle,84,568),W(t,84,598,732,134,18),t.fillStyle=s.accentSoft,t.fill(),t.fillStyle=s.ink,t.font='500 22px "PingFang SC", "Noto Sans SC", sans-serif',ve(t,`“${i.quote}”`,684,3).forEach((o,c)=>t.fillText(o,108,642+c*34));let d=782;return t.fillStyle=s.accent,t.font='700 22px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText("🎚️ 声场配比配方",84,d),d+=34,i.tracks.slice(0,5).forEach(o=>{W(t,84,d,732,46,12),t.fillStyle=s.cardSub,t.fill(),t.fillStyle=s.ink,t.font='700 19px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(o.name,104,d+30);const c=330,h=380;W(t,c,d+18,h,10,5),t.fillStyle=s.border,t.fill(),W(t,c,d+18,Math.max(12,h*o.volumePct/100),10,5),t.fillStyle=s.accent,t.fill(),t.fillStyle=s.muted,t.font='700 18px "JetBrains Mono", monospace',t.textAlign="right",t.fillText(`${o.volumePct}%`,796,d+30),t.textAlign="left",d+=58}),t.strokeStyle=s.border,t.lineWidth=1.5,t.beginPath(),t.moveTo(84,1092),t.lineTo(816,1092),t.stroke(),t.fillStyle=s.muted,t.font='500 19px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText("Living Soundscape Map · 纯 Web Audio 实时声景工作室",84,1132),t.fillStyle=s.accent,t.font='700 19px "JetBrains Mono", monospace',t.textAlign="right",t.fillText(new Date().toISOString().slice(0,10),816,1132),t.textAlign="left",a.toDataURL("image/png")}function we(i){const n=Qe(i),e=document.createElement("a");e.href=n,e.download=`声景明信片-${i.title.slice(0,12)}.png`,e.click()}function Q(i){return String(i??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function ge(i){if(Math.abs(i)<.08)return"居中 C";const n=Math.round(Math.abs(i)*100);return i<0?`偏左 L${n}`:`偏右 R${n}`}function Ze(i){let n="all";i.innerHTML=`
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
          <span class="mono-tag">ARCHIVE MAP · ${te.length} 内置地标</span>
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
  `;const e=i.querySelector("#city-map-svg"),a=i.querySelector("#map-pins-layer"),t=i.querySelector("#map-coords-readout"),r=i.querySelector("#map-cat-pills"),s=i.querySelector("#map-inspector");i.querySelector("#map-go-collect").addEventListener("click",()=>{N("collect")}),i.querySelector("#map-random-mix").addEventListener("click",()=>{b.applyRandomInspirationMix()});const u=()=>{const o=b.getAllTracks();return n==="all"?o:o.filter(c=>c.category===n)},l=()=>{const o=["all","nature","city","indoor","custom"];r.innerHTML=o.map(c=>{const h=c==="all"?b.getAllTracks().length:b.getAllTracks().filter(p=>p.category===c).length;return`
          <button
            class="filter-pill ${n===c?"is-active":""}"
            data-map-cat="${c}"
            type="button"
          >${le[c].label} (${h})</button>
        `}).join("")},m=()=>{const o=u();a.innerHTML=o.map(c=>{const h=b.getTrackState(c.id),p=b.selectedMapTrackId===c.id,v=ue[c.id]||ue.custom;return`
          <g
            class="map-pin-group ${h.active?"is-active":""} ${p?"is-selected":""} ${c.isCustom?"is-custom":""}"
            transform="translate(${c.mapX}, ${c.mapY})"
            data-pin-id="${Q(c.id)}"
            role="button"
            tabindex="0"
            aria-label="${Q(c.name)} · ${h.active?"播放中":"未开启"}"
          >
            ${h.active?'<circle class="pin-ripple" r="18" /><circle class="pin-ripple pin-ripple-2" r="18" />':""}
            <circle class="pin-hit-area" r="28" fill="transparent" />
            <circle class="pin-body" r="17" />
            <g transform="translate(-9, -9)" class="pin-svg-icon">${v}</g>
            <g transform="translate(0, 29)">
              <rect class="pin-label-bg" x="-42" y="-10" width="84" height="20" rx="10" />
              <text class="pin-label-txt" text-anchor="middle" y="4">${Q(c.shortName)}</text>
            </g>
          </g>
        `}).join("")};let f=null;const g=()=>{const o=u();let c=b.selectedMapTrackId?b.getTrackById(b.selectedMapTrackId):void 0;if(c||(c=b.getActiveTracks()[0]||o[0]),!c){f=null,s.innerHTML=`
        <div class="empty-block">
          <div class="empty-icon">🎙️</div>
          <h3>还没有自定义的角落收录</h3>
          <p>点击地图任意空白处，或前往收录台录制一段属于你的生活环境声。</p>
          <button id="empty-collect-btn" class="btn btn-primary btn-sm" type="button">前往收录新声景</button>
        </div>
      `,s.querySelector("#empty-collect-btn")?.addEventListener("click",()=>N("collect"));return}const h=b.getTrackState(c.id),p=Math.round(h.volume*100),v=Math.round(h.pan*100),w=le[c.category];if(f===c.id){const S=s.querySelector("#insp-vol"),k=s.querySelector("#insp-vol-num"),M=s.querySelector("#insp-pan"),T=s.querySelector("#insp-pan-num"),q=s.querySelector("#insp-toggle-btn");S&&document.activeElement!==S&&(S.value=String(p)),k&&(k.textContent=`${p}%`),M&&document.activeElement!==M&&(M.value=String(v)),T&&(T.textContent=ge(h.pan)),q&&(q.className=`btn ${h.active?"btn-accent-live":"btn-primary"}`,q.textContent=h.active?"❚❚ 暂停此声景":"▶ 开启此声景");return}f=c.id,s.innerHTML=`
      <div class="inspector-top">
        <span class="badge-pill">${w.label}</span>
        <span class="mono-num">${Q(c.timeOfDay)} · ${Q(c.weather)}</span>
      </div>

      <h3 class="inspector-title">${Q(c.name)}</h3>
      <div class="inspector-loc">📍 ${Q(c.location)}</div>

      <blockquote class="inspector-story">“${Q(c.story)}”</blockquote>

      <div class="inspector-controls">
        <div class="control-line">
          <label for="insp-vol">轨道音量</label>
          <input id="insp-vol" class="studio-slider" type="range" min="0" max="100" value="${p}" />
          <span id="insp-vol-num" class="mono-num">${p}%</span>
        </div>
        <div class="control-line">
          <label for="insp-pan">立体声像</label>
          <input id="insp-pan" class="studio-slider" type="range" min="-100" max="100" value="${v}" />
          <span id="insp-pan-num" class="mono-num">${ge(h.pan)}</span>
        </div>
      </div>

      <div class="inspector-actions">
        <button id="insp-toggle-btn" class="btn ${h.active?"btn-accent-live":"btn-primary"}" type="button">
          ${h.active?"❚❚ 暂停此声景":"▶ 开启此声景"}
        </button>
        <button id="insp-mixer-btn" class="btn btn-soft" type="button">🎚️ 去混音台</button>
        <button id="insp-postcard-btn" class="btn btn-outline btn-sm" type="button">🖼️ 存明信片</button>
        ${c.isCustom?'<button id="insp-del-btn" class="btn btn-ghost btn-sm" type="button">🗑️ 移除地标</button>':""}
      </div>

      <div class="inspector-foot-hint">
        💡 提示：多个地标可同时点亮叠加混音，或在地图空白处点击直接钉入你的新录音。
      </div>
    `;const y=c,x=c.id;s.querySelector("#insp-toggle-btn").addEventListener("click",()=>{b.toggleTrack(x)}),s.querySelector("#insp-mixer-btn").addEventListener("click",()=>{N("mixer")}),s.querySelector("#insp-postcard-btn").addEventListener("click",()=>{const S=b.getActiveTracks(),k=S.length>0?S.map(M=>({name:M.name,volumePct:Math.round(b.getTrackState(M.id).volume*100)})):[{name:y.name,volumePct:Math.round(h.volume*100)}];we({title:y.name,subtitle:`📍 ${y.location} · ${y.timeOfDay} ${y.weather}`,coords:de(y.mapX,y.mapY),quote:y.story,badge:le[y.category].label,tracks:k,theme:b.theme}),A(`已生成「${y.name}」高清声景明信片 PNG 🖼️`,"success")}),s.querySelector("#insp-vol").addEventListener("input",S=>{const k=Number(S.currentTarget.value);s.querySelector("#insp-vol-num").textContent=`${k}%`,b.setTrackVolume(x,k/100)}),s.querySelector("#insp-pan").addEventListener("input",S=>{const k=Number(S.currentTarget.value)/100;s.querySelector("#insp-pan-num").textContent=ge(k),b.setTrackPan(x,k)}),s.querySelector("#insp-del-btn")?.addEventListener("click",()=>{b.removeCustomTrack(x)})};r.addEventListener("click",o=>{const c=o.target.closest("[data-map-cat]");c&&(n=c.dataset.mapCat,l(),m(),g())}),e.addEventListener("mousemove",o=>{const c=e.getBoundingClientRect(),h=Math.round((o.clientX-c.left)/c.width*960),p=Math.round((o.clientY-c.top)/c.height*560);t.textContent=de(h,p)}),e.addEventListener("click",o=>{const c=o.target.closest("[data-pin-id]");if(c){const w=c.dataset.pinId;b.selectedMapTrackId=w,b.toggleTrack(w);return}if(window.innerWidth<=760)return;const h=e.getBoundingClientRect(),p=Math.max(40,Math.min(920,Math.round((o.clientX-h.left)/h.width*960))),v=Math.max(40,Math.min(520,Math.round((o.clientY-h.top)/h.height*560)));N("collect",{x:p,y:v})});const d=()=>{l(),m(),g()};return d(),b.subscribe(d)}function Je(i,n){let e=0,a=!0;const t=i.getContext("2d");if(!t)return()=>{};const r=()=>{if(!a)return;const s=Math.min(window.devicePixelRatio||1,2),u=i.getBoundingClientRect(),l=Math.max(240,Math.floor(u.width)),m=Math.max(88,Math.floor(u.height));(i.width!==Math.floor(l*s)||i.height!==Math.floor(m*s))&&(i.width=Math.floor(l*s),i.height=Math.floor(m*s)),t.setTransform(s,0,0,s,0,0);const g=b.theme==="dark"?"#0B1218":"#0F1A22",d="rgba(45, 212, 191, 0.12)",o="#2DD4BF",c="#FB923C";t.fillStyle=g,t.fillRect(0,0,l,m),t.strokeStyle=d,t.lineWidth=1,t.beginPath(),t.moveTo(0,m/2),t.lineTo(l,m/2);for(let y=l/6;y<l;y+=l/6)t.moveTo(y,0),t.lineTo(y,m);t.stroke();const{timeDomain:h,frequency:p,db:v}=b.engine.getVisualizerData(),w=b.getActiveTracks().length;if(n){const y=w===0||!Number.isFinite(v)?"-∞ dB":`${v.toFixed(1)} dB`;n(y)}if(w===0||b.isMuted||!h||!p)t.strokeStyle="rgba(45, 212, 191, 0.35)",t.lineWidth=1.6,t.beginPath(),t.moveTo(0,m/2),t.lineTo(l,m/2),t.stroke();else if(b.vizMode==="wave"){t.strokeStyle=o,t.lineWidth=2,t.beginPath();const y=Math.max(1,Math.floor(h.length/l));let x=0;for(let S=0;S<h.length;S+=y){const k=(h[S]-128)/128,M=m/2+k*(m*.42);x===0?t.moveTo(x,M):t.lineTo(x,M),x+=l/(h.length/y)}t.stroke()}else{const x=(l-24)/44,S=Math.floor(p.length*.48);for(let k=0;k<44;k++){const M=Math.floor(k/44*S),T=p[M]/255,q=Math.max(3,T*(m-22)),B=12+k*x,E=m-10-q;t.fillStyle=T>.72?c:o,t.fillRect(B+1,E,Math.max(2,x-3),q)}}e=window.requestAnimationFrame(r)};return e=window.requestAnimationFrame(r),()=>{a=!1,window.cancelAnimationFrame(e)}}function Ke(i){let n=0,e=!0,a=0;const t=i.getContext("2d");if(!t)return()=>{};const r=()=>{if(!e)return;const s=Math.min(window.devicePixelRatio||1,2),u=i.getBoundingClientRect(),l=Math.max(160,Math.round(u.width||260)),m=Math.round(l*s);(i.width!==m||i.height!==m)&&(i.width=m,i.height=m),t.setTransform(s,0,0,s,0,0),t.clearRect(0,0,l,l);const{rms:f}=b.engine.getVisualizerData(),g=b.getActiveTracks().length>0&&!b.isMuted;a+=g?.018:.008;const d=l/260,o=l/2,c=l/2,h=g?Math.min(1,f*5.2):0,p=Math.sin(a)*7*d;for(let v=2;v>=0;v--){const w=(58+v*24)*d+p*(v*.45+.5)+h*18*d;t.beginPath(),t.arc(o,c,Math.max(8,w),0,Math.PI*2),t.fillStyle=v===0?"rgba(20, 184, 166, 0.24)":v===1?"rgba(20, 184, 166, 0.12)":"rgba(20, 184, 166, 0.06)",t.fill()}if(b.timer.running&&b.timer.totalSeconds>0){const v=b.timer.remainingSeconds/b.timer.totalSeconds;t.beginPath(),t.arc(o,c,108*d,-Math.PI/2,-Math.PI/2+Math.PI*2*v),t.strokeStyle=b.timer.fading?"#FB923C":"#14B8A6",t.lineWidth=4.5*d,t.lineCap="round",t.stroke()}n=window.requestAnimationFrame(r)};return n=window.requestAnimationFrame(r),()=>{e=!1,window.cancelAnimationFrame(n)}}function I(i){return String(i??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function Be(i){if(Math.abs(i)<.08)return"C";const n=Math.round(Math.abs(i)*100);return i<0?`L${n}`:`R${n}`}function et(i,n){let e=!1;const a=n.get("mix");a&&b.applyMixFromParam(a).then(k=>{k&&A("已加载分享的专属声景混音配方 ✨","success")}),i.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">多轨声学混音台</h2>
        <p class="page-desc">实时调节 ${te.length} 组程序化声景与自定义录音的音量、立体声像（L/R）、空间暖度与自然混响，打造专属背景音场。</p>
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

    <!-- 多轨推子矩阵 -->
    <section class="mixer-channels-grid" id="mixer-channels-grid" aria-label="多轨声景推子列表"></section>
  `;const t=i.querySelector("#mixer-scope-canvas"),r=i.querySelector("#mixer-db-readout"),s=i.querySelector("#mixer-active-count"),u=i.querySelector("#mixer-active-only-btn"),l=i.querySelector("#viz-wave-btn"),m=i.querySelector("#viz-spec-btn"),f=i.querySelector("#mixer-master-vol"),g=i.querySelector("#mixer-master-val"),d=i.querySelector("#mixer-warmth"),o=i.querySelector("#mixer-warmth-val"),c=i.querySelector("#mixer-reverb"),h=i.querySelector("#mixer-reverb-val"),p=i.querySelector("#mixer-channels-grid"),v=i.querySelector("#mixer-save-form"),w=Je(t,k=>{r.textContent=k});l.addEventListener("click",()=>b.setVizMode("wave")),m.addEventListener("click",()=>b.setVizMode("spectrum")),f.addEventListener("input",()=>{b.setMasterVolume(Number(f.value)/100)}),d.addEventListener("input",()=>{b.setWarmth(Number(d.value)/100)}),c.addEventListener("input",()=>{b.setReverb(Number(c.value)/100)}),i.querySelector("#mixer-random-btn").addEventListener("click",()=>{b.applyRandomInspirationMix()}),i.querySelector("#mixer-postcard-btn").addEventListener("click",()=>{const k=b.getActiveTracks();if(k.length===0){A("请先开启至少 1 条声轨再生成混音明信片","error");return}const M=k[0];we({title:k.length===1?M.name:`${M.shortName} · 多轨私享混音`,subtitle:`${k.length} 轨立体声场 · 混响 ${Math.round(b.reverb*100)}%`,coords:"LIVE MIX STUDIO · 60FPS",quote:M.story,badge:"多轨混音配方",tracks:k.map(T=>({name:T.shortName,volumePct:Math.round(b.getTrackState(T.id).volume*100)})),theme:b.theme}),A("🖼️ 已生成并下载当前混音明信片 PNG","success")}),i.querySelector("#mixer-mute-btn").addEventListener("click",()=>{b.toggleMuteOrStartDefault()}),i.querySelector("#mixer-clear-btn").addEventListener("click",()=>b.clearAllTracks()),i.querySelector("#mixer-focus-btn").addEventListener("click",()=>N("focus")),i.querySelector("#mixer-share-btn").addEventListener("click",async()=>{const k=b.encodeCurrentMixParam();if(!k){A("请先开启至少 1 条声轨再生成分享链接","error");return}const M=$e("mixer",{mix:k});try{await navigator.clipboard.writeText(M),A("已复制当前混音直达链接，发给好友点开即听 🔗","success")}catch{A(M)}}),i.querySelector("#mixer-save-open").addEventListener("click",()=>{v.hidden=!v.hidden,v.hidden||i.querySelector("#mixer-recipe-name").focus()}),i.querySelector("#mixer-save-cancel").addEventListener("click",()=>{v.hidden=!0}),v.addEventListener("submit",k=>{k.preventDefault();const M=i.querySelector("#mixer-recipe-name"),T=i.querySelector("#mixer-recipe-tag");b.saveCurrentMixAsRecipe(M.value,T.value)&&(v.reset(),v.hidden=!0)});let y="";const x=()=>{const k=b.getAllTracks(),M=b.getActiveTracks();s.textContent=`${M.length} / ${k.length} 轨运行`,u.classList.toggle("is-active",e),l.classList.toggle("is-active",b.vizMode==="wave"),m.classList.toggle("is-active",b.vizMode==="spectrum");const T=Math.round(b.masterVolume*100);document.activeElement!==f&&(f.value=String(T)),g.textContent=`${T}%`;const q=Math.round(b.warmth*100);document.activeElement!==d&&(d.value=String(q)),o.textContent=q<15?"通透":q<60?`柔和 ${q}%`:`暖绒助眠 ${q}%`;const B=Math.round(b.reverb*100);document.activeElement!==c&&(c.value=String(B)),h.textContent=B<6?"干声":B<45?`微润 ${B}%`:`大厅回响 ${B}%`;const E=e?k.filter(L=>b.getTrackState(L.id).active):k;if(E.length===0){y="__empty__",p.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0 0 12px;">当前没有运行中的声轨。可以点击下方按钮随机组合灵感，或关闭「仅看运行中」查看全部 ${k.length} 轨。</p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button id="empty-random-mix" class="btn btn-primary btn-sm" type="button">🎲 随机灵感混音</button>
            <button id="empty-show-all" class="btn btn-outline btn-sm" type="button">显示全部声轨</button>
          </div>
        </div>
      `;return}const F=E.map(L=>L.id).join("|");if(F!==y){y=F,p.innerHTML=E.map(L=>{const $=b.getTrackState(L.id),_=b.soloTrackId===L.id,U=Math.round($.volume*100),O=Math.round($.pan*100),D=ue[L.id]||ue.custom;return`
            <article class="surface-card channel-card ${$.active?"is-active":""}" data-channel-id="${I(L.id)}">
              <div class="channel-top">
                <button class="channel-power-btn ${$.active?"is-on":""}" data-ch-toggle="${I(L.id)}" type="button" title="开关此声轨">
                  <svg viewBox="0 0 18 18" width="18" height="18" fill="none">${D}</svg>
                </button>
                <div class="channel-meta">
                  <div class="channel-name-row">
                    <strong class="channel-name">${I(L.name)}</strong>
                    <span class="badge-pill badge-subtle">${le[L.category].label}</span>
                  </div>
                  <div class="channel-sub">${I(L.location)} · ${I(L.weather)}</div>
                </div>
                <button
                  class="solo-btn ${_?"is-solo":""}"
                  data-ch-solo="${I(L.id)}"
                  type="button"
                  title="独奏试听 Solo"
                >S</button>
              </div>

              <div class="channel-faders">
                <div class="fader-row">
                  <span class="fader-tag">VOL</span>
                  <input class="studio-slider" data-ch-vol="${I(L.id)}" type="range" min="0" max="100" value="${U}" />
                  <span class="mono-num fader-num" data-ch-vol-num="${I(L.id)}">${$.active?`${U}%`:"OFF"}</span>
                </div>
                <div class="fader-row">
                  <span class="fader-tag">PAN</span>
                  <input class="studio-slider slider-pan" data-ch-pan="${I(L.id)}" type="range" min="-100" max="100" value="${O}" />
                  <button
                    class="pan-reset-btn mono-num fader-num"
                    data-ch-pan-reset="${I(L.id)}"
                    type="button"
                    title="点击将声像回中 (C)"
                  >${Be($.pan)}</button>
                </div>
              </div>
            </article>
          `}).join("");return}E.forEach(L=>{const $=p.querySelector(`[data-channel-id="${L.id}"]`);if(!$)return;const _=b.getTrackState(L.id),U=b.soloTrackId===L.id,O=Math.round(_.volume*100),D=Math.round(_.pan*100);$.classList.toggle("is-active",_.active),$.querySelector("[data-ch-toggle]")?.classList.toggle("is-on",_.active),$.querySelector("[data-ch-solo]")?.classList.toggle("is-solo",U);const z=$.querySelector("[data-ch-vol]");z&&document.activeElement!==z&&(z.value=String(O));const ne=$.querySelector("[data-ch-vol-num]");ne&&(ne.textContent=_.active?`${O}%`:"OFF");const ae=$.querySelector("[data-ch-pan]");ae&&document.activeElement!==ae&&(ae.value=String(D));const ie=$.querySelector("[data-ch-pan-reset]");ie&&(ie.textContent=Be(_.pan))})};u.addEventListener("click",()=>{e=!e,x()}),p.addEventListener("click",k=>{const M=k.target;if(M.closest("#empty-random-mix")){b.applyRandomInspirationMix();return}if(M.closest("#empty-show-all")){e=!1,x();return}const T=M.closest("[data-ch-toggle]");if(T){b.toggleTrack(T.dataset.chToggle);return}const q=M.closest("[data-ch-solo]");if(q){b.toggleSolo(q.dataset.chSolo);return}const B=M.closest("[data-ch-pan-reset]");B&&(b.setTrackPan(B.dataset.chPanReset,0),A("立体声像已回中 (C)"))}),p.addEventListener("input",k=>{const M=k.target;M.dataset.chVol?b.setTrackVolume(M.dataset.chVol,Number(M.value)/100):M.dataset.chPan&&b.setTrackPan(M.dataset.chPan,Number(M.value)/100)}),x();const S=b.subscribe(x);return()=>{w(),S()}}const tt=["全部","深度专注","自然放空","独处疗愈","助眠小憩"];function V(i){return String(i??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function nt(i){let n="全部";i.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">场景配方与私人声景档案</h2>
        <p class="page-desc">一键唤醒 ${G.length} 组精选城市生活与助眠瞬间，按心境筛选配方、导出声景明信片，并支持 JSON 跨设备备份。</p>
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
        <h3>✨ 策展生活场景配方（${G.length} 组）</h3>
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
  `;const e=i.querySelector("#recipe-tag-filters"),a=i.querySelector("#builtin-recipes-grid"),t=i.querySelector("#user-recipes-grid"),r=i.querySelector("#custom-tracks-grid"),s=i.querySelector("#scenes-save-form"),u=i.querySelector("#scenes-import-file"),l=d=>{const o=b.activePresetId===d.id,c=Object.entries(d.mix).map(([h,p])=>{const v=b.getTrackById(h),w=Math.round(p*100);return`
          <div class="mix-bar-row">
            <span>${V(v?.shortName??h)}</span>
            <div class="mix-bar-track"><div class="mix-bar-fill" style="width:${w}%"></div></div>
            <span class="mono-num">${w}%</span>
          </div>
        `}).join("");return`
      <article class="surface-card recipe-card ${o?"is-active":""}">
        <div class="recipe-card-top">
          <span class="badge-pill">${V(d.tag||"场景")}</span>
          ${o?'<span class="live-chip">● 正在播放</span>':""}
        </div>
        <h4 class="recipe-card-title">${V(d.name)}</h4>
        <p class="recipe-card-desc">${V(d.desc)}</p>
        <div class="mix-bars">${c}</div>
        <div class="recipe-card-actions">
          <button class="btn ${o?"btn-accent-live":"btn-primary"} btn-sm" data-apply-recipe="${V(d.id)}" type="button">
            ${o?"重新加载":"▶ 一键启声"}
          </button>
          <button class="btn btn-soft btn-sm" data-share-recipe="${V(d.id)}" type="button">🔗 分享</button>
          <button class="btn btn-outline btn-sm" data-postcard-recipe="${V(d.id)}" type="button" title="导出高清声景明信片 PNG">🖼️ 明信片</button>
          ${d.isCustom?`<button class="btn btn-ghost btn-sm" data-del-recipe="${V(d.id)}" type="button">删除</button>`:""}
        </div>
      </article>
    `},m=()=>{e.innerHTML=tt.map(o=>`
        <button
          class="filter-pill ${n===o?"is-active":""}"
          data-recipe-tag="${o}"
          type="button"
        >${o}</button>
      `).join("");const d=n==="全部"?G:G.filter(o=>o.tag===n);a.innerHTML=d.map(l).join(""),b.savedRecipes.length===0?t.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">还没有保存的个人配方。去「混音台」调出你喜欢的比例，点一下「＋ 保存为配方」即可随时复用。</p>
        </div>
      `:t.innerHTML=b.savedRecipes.map(l).join(""),b.customTracks.length===0?r.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">尚未收录自定义角落声景。支持麦克风现场录制 20 秒或上传本地短音频，存入 IndexedDB 持久循环播放。</p>
        </div>
      `:r.innerHTML=b.customTracks.map(o=>{const c=b.getTrackState(o.id);return`
            <article class="surface-card recipe-card ${c.active?"is-active":""}">
              <div class="recipe-card-top">
                <span class="badge-pill">自定义收录</span>
                <span class="mono-num">${V(o.timeOfDay)} · ${V(o.weather)}</span>
              </div>
              <h4 class="recipe-card-title">${V(o.name)}</h4>
              <p class="recipe-card-desc">📍 ${V(o.location)} — ${V(o.story)}</p>
              <div class="recipe-card-actions">
                <button class="btn ${c.active?"btn-accent-live":"btn-primary"} btn-sm" data-play-custom="${V(o.id)}" type="button">
                  ${c.active?"❚❚ 暂停":"▶ 播放"}
                </button>
                <button class="btn btn-soft btn-sm" data-locate-custom="${V(o.id)}" type="button">🗺️ 地图定位</button>
                <button class="btn btn-ghost btn-sm" data-del-custom="${V(o.id)}" type="button">删除</button>
              </div>
            </article>
          `}).join("")},f=async d=>{const o=d.target,c=o.closest("[data-recipe-tag]");if(c){n=c.dataset.recipeTag||"全部",m();return}const h=o.closest("[data-apply-recipe]");if(h){const k=h.dataset.applyRecipe,T=[...G,...b.savedRecipes].find(q=>q.id===k);T&&(await b.applyRecipe(T),A(`已唤醒场景配方「${T.name}」`,"success"));return}const p=o.closest("[data-share-recipe]");if(p){const k=p.dataset.shareRecipe,T=[...G,...b.savedRecipes].find(q=>q.id===k);if(T){const q=Object.entries(T.mix).map(([E,F])=>`${E}:${Math.round(F*100)}`).join(","),B=$e("mixer",{mix:q});try{await navigator.clipboard.writeText(B),A(`已复制「${T.name}」分享链接 🔗`,"success")}catch{A(B)}}return}const v=o.closest("[data-postcard-recipe]");if(v){const k=v.dataset.postcardRecipe,T=[...G,...b.savedRecipes].find(q=>q.id===k);T&&(we({title:T.name,subtitle:`策展生活场景配方 · ${Object.keys(T.mix).length} 轨精调`,coords:"CURATED SOUNDSCAPE RECIPE",quote:T.desc,badge:T.tag||"场景配方",tracks:Object.entries(T.mix).map(([q,B])=>({name:b.getTrackById(q)?.shortName??q,volumePct:Math.round(B*100)})),theme:b.theme}),A(`🖼️ 已下载「${T.name}」高清明信片`,"success"));return}const w=o.closest("[data-del-recipe]");if(w){b.deleteSavedRecipe(w.dataset.delRecipe);return}const y=o.closest("[data-play-custom]");if(y){await b.toggleTrack(y.dataset.playCustom);return}const x=o.closest("[data-locate-custom]");if(x){b.selectedMapTrackId=x.dataset.locateCustom,N("map");return}const S=o.closest("[data-del-custom]");S&&await b.removeCustomTrack(S.dataset.delCustom)};i.addEventListener("click",f),i.querySelector("#scenes-save-current").addEventListener("click",()=>{s.hidden=!s.hidden}),i.querySelector("#scenes-save-cancel").addEventListener("click",()=>{s.hidden=!0}),s.addEventListener("submit",d=>{d.preventDefault();const o=i.querySelector("#scenes-recipe-name").value,c=i.querySelector("#scenes-recipe-tag").value;b.saveCurrentMixAsRecipe(o,c)&&(s.reset(),s.hidden=!0)}),i.querySelector("#scenes-go-collect").addEventListener("click",()=>N("collect")),i.querySelector("#scenes-export-btn").addEventListener("click",()=>{const d=new Blob([b.exportBackupJson()],{type:"application/json;charset=utf-8"}),o=URL.createObjectURL(d),c=document.createElement("a");c.href=o,c.download=`角落留声机-配方备份-${new Date().toISOString().slice(0,10)}.json`,c.click(),URL.revokeObjectURL(o),A("💾 已导出声景配方与偏好备份","success")}),i.querySelector("#scenes-import-btn").addEventListener("click",()=>u.click()),u.addEventListener("change",async()=>{const d=u.files?.[0];if(d)try{b.importBackupJson(await d.text()),A("📂 备份已导入恢复","success")}catch{A("备份文件格式无效，请选择本应用导出的 JSON 文件","error")}finally{u.value=""}}),m();const g=b.subscribe(m);return()=>{g(),i.removeEventListener("click",f)}}function at(i){const n=Math.floor(i/60),e=i%60;return`${String(n).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function st(i){let n=b.timer.mode||"focus",e=!1,a=0,t=0;i.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">专注与助眠声场室</h2>
        <p class="page-desc">屏蔽多余控件的极简呼吸空间。支持 4-4-6 节拍呼吸引导与全屏沉浸模式，定时结束前 7 秒平滑淡出。</p>
      </div>
      <div class="page-head-actions">
        <span id="focus-today-stat" class="focus-today-stat mono-num">今日已沉淀 0 分钟</span>
        <div class="segmented-switch" role="group" aria-label="定时模式">
          <button id="mode-focus-btn" class="seg-btn ${n==="focus"?"is-active":""}" type="button">🍅 番茄专注</button>
          <button id="mode-sleep-btn" class="seg-btn ${n==="sleep"?"is-active":""}" type="button">🌙 助眠渐隐</button>
        </div>
      </div>
    </div>

    <div class="surface-card focus-sanctuary">
      <div class="focus-utility-row">
        <button id="focus-breath-btn" class="filter-pill" type="button">🫁 4-4-6 呼吸引导</button>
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
  `;const r=i.querySelector("#focus-orb-canvas"),s=i.querySelector("#focus-clock-digits"),u=i.querySelector("#focus-clock-state"),l=i.querySelector("#focus-stop-btn"),m=i.querySelector("#mode-focus-btn"),f=i.querySelector("#mode-sleep-btn"),g=i.querySelector("#focus-scene-chips"),d=i.querySelector("#focus-today-stat"),o=i.querySelector("#focus-breath-btn"),c=i.querySelector("#breath-guide-pill"),h=i.querySelector("#breath-phase-text"),p=i.querySelector("#focus-fullscreen-btn"),v=Ke(r),w=()=>{const T=(Date.now()-t)/1e3%14;if(T<4){const q=Math.ceil(4-T);h.textContent=`缓缓吸气 Inhale · ${q}s`}else if(T<8){const q=Math.ceil(8-T);h.textContent=`轻柔屏息 Hold · ${q}s`}else{const q=Math.ceil(14-T);h.textContent=`彻底呼气 Exhale · ${q}s`}};o.addEventListener("click",()=>{e=!e,o.classList.toggle("is-active",e),c.hidden=!e,e?(t=Date.now(),w(),a=window.setInterval(w,200),A("已开启 4-4-6 放松呼吸节拍 🫁")):a&&(window.clearInterval(a),a=0)});let y=!1;const x=()=>{const T=!!document.fullscreenElement||y;document.body.classList.toggle("is-immersive-focus",y),p.classList.toggle("is-active",T),p.textContent=T?"✕ 退出沉浸":"⛶ 沉浸全屏"};p.addEventListener("click",async()=>{if(y){y=!1,x();return}try{!document.fullscreenElement&&document.documentElement.requestFullscreen?await document.documentElement.requestFullscreen():document.fullscreenElement?await document.exitFullscreen():(y=!0,x(),A("已进入移动端沉浸专注模式 ✨"))}catch{y=!y,x(),A(y?"已进入沉浸专注模式 ✨":"已退出沉浸模式")}}),document.addEventListener("fullscreenchange",x),m.addEventListener("click",()=>{n="focus",m.classList.add("is-active"),f.classList.remove("is-active"),b.timer.running&&(b.timer.mode="focus"),b.setWarmth(.15),A("已切换至番茄专注模式（清澈通透声场）🍅")}),f.addEventListener("click",()=>{n="sleep",f.classList.add("is-active"),m.classList.remove("is-active"),b.timer.running&&(b.timer.mode="sleep"),b.setWarmth(.62),b.setReverb(.32),A("已自动柔化高频（暖绒滤镜 62% · 微润混响）🌙")});const S=Array.from(i.querySelectorAll("[data-mins]"));S.forEach(T=>{T.addEventListener("click",()=>{b.startTimer(Number(T.dataset.mins),n)})}),i.querySelector("#focus-custom-form").addEventListener("submit",T=>{T.preventDefault();const q=i.querySelector("#focus-custom-mins"),B=Math.max(1,Math.min(180,Number(q.value)||25));b.startTimer(B,n)}),l.addEventListener("click",()=>b.cancelTimer(!0)),g.addEventListener("click",T=>{const q=T.target.closest("[data-quick-preset]");if(!q)return;const B=G.find(E=>E.id===q.dataset.quickPreset);B&&(b.applyRecipe(B),A(`已切换声景「${B.name}」`))});const k=()=>{const T=b.timer;if(s.textContent=T.running?at(T.remainingSeconds):"00:00",l.disabled=!T.running,d.textContent=`今日已沉淀 ${b.focusMinutesToday} 分钟`,S.forEach(E=>{const F=Number(E.dataset.mins);E.classList.toggle("is-active",T.running&&T.totalSeconds===F*60)}),T.fading)u.textContent="结束前 7 秒 · 声景正在温柔淡出…";else if(T.running)u.textContent=T.mode==="sleep"?"助眠声场运行中 · 安心闭眼":"深度专注中 · 保持呼吸节奏";else{const E=b.getActiveTracks().length;u.textContent=E>0?`${E} 轨播放中 · 选时长定时`:"选择下方时长开启声场定时"}const q=n==="sleep"?"助眠小憩":"深度专注",B=[...G].sort((E,F)=>{const L=E.tag===q?0:1,$=F.tag===q?0:1;return L-$});g.innerHTML=B.map(E=>`
      <button
        class="filter-pill ${b.activePresetId===E.id?"is-active":""}"
        data-quick-preset="${E.id}"
        type="button"
      >${E.tag==="助眠小憩"?"🌙 ":""}${E.name}</button>
    `).join("")};k(),x();const M=b.subscribe(k);return()=>{v(),M(),a&&window.clearInterval(a),document.body.classList.remove("is-immersive-focus"),document.removeEventListener("fullscreenchange",x)}}const be=20,it=12*1024*1024;function rt(i,n){let e=Math.max(40,Math.min(920,Number(n.get("x"))||480)),a=Math.max(40,Math.min(520,Number(n.get("y"))||280)),t=null,r=null,s=null,u=null,l=null,m=0,f=0,g=0;const d=new Date,o=`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;i.innerHTML=`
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
            <span id="collect-coords-text" class="mono-num">${de(e,a)}</span>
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
              <input id="f-time" class="studio-input mono-num" type="text" value="${o}" maxlength="12" />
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
  `;const c=i.querySelector("#tab-mic"),h=i.querySelector("#tab-upload"),p=i.querySelector("#panel-mic"),v=i.querySelector("#panel-upload"),w=i.querySelector("#rec-dot"),y=i.querySelector("#rec-status"),x=i.querySelector("#rec-clock"),S=i.querySelector("#mic-meter-fill"),k=i.querySelector("#btn-rec-start"),M=i.querySelector("#btn-rec-stop"),T=i.querySelector("#btn-rec-reset"),q=i.querySelector("#rec-error-banner"),B=i.querySelector("#upload-error-banner"),E=i.querySelector("#audio-file-input"),F=i.querySelector("#upload-file-label"),L=i.querySelector("#audio-dropzone"),$=i.querySelector("#preview-box"),_=i.querySelector("#preview-audio"),U=i.querySelector("#preview-duration"),O=i.querySelector("#collect-waveform-canvas"),D=i.querySelector("#btn-submit-collect"),z=i.querySelector("#form-error-banner"),ne=i.querySelector("#mini-map-picker"),ae=i.querySelector("#mini-pin-marker"),ie=i.querySelector("#collect-coords-text"),Re=async C=>{const P=window.AudioContext||window.webkitAudioContext;if(!P)return;const K=new P;try{const Y=await C.arrayBuffer(),j=await K.decodeAudioData(Y);U.textContent=`${j.duration.toFixed(1)}s · ${j.sampleRate/1e3}kHz`;const H=Math.min(window.devicePixelRatio||1,2),R=O.clientWidth||380,ee=60;O.width=Math.floor(R*H),O.height=Math.floor(ee*H);const X=O.getContext("2d");X.setTransform(H,0,0,H,0,0),X.clearRect(0,0,R,ee);const pe=j.getChannelData(0),re=68,Te=Math.max(1,Math.floor(pe.length/re)),Me=Math.max(2,(R-(re-1)*2)/re),Ve=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#0f766e";for(let oe=0;oe<re;oe++){let ce=0;const Se=oe*Te,Ge=Math.min(pe.length,Se+Te);for(let he=Se;he<Ge;he++){const Ce=Math.abs(pe[he]);Ce>ce&&(ce=Ce)}const qe=Math.max(4,Math.min(ee-6,ce*(ee-6)*1.15)),Pe=oe*(Me+2),Ne=(ee-qe)/2;X.fillStyle=Ve,X.globalAlpha=.4+Math.min(.6,ce*.9),X.fillRect(Pe,Ne,Me,qe)}X.globalAlpha=1}catch{U.textContent="已就绪"}finally{K.close()}},me=C=>{r&&(URL.revokeObjectURL(r),r=null),t=C,C?(r=URL.createObjectURL(C),_.src=r,$.hidden=!1,D.disabled=!1,Re(C)):(_.removeAttribute("src"),U.textContent="",$.hidden=!0,D.disabled=!0)},se=()=>{if(f&&(window.clearInterval(f),f=0),m&&(window.cancelAnimationFrame(m),m=0),s&&s.state==="recording")try{s.stop()}catch{}u?.getTracks().forEach(C=>C.stop()),u=null,l&&(l.close(),l=null),S.style.width="0%",w.classList.remove("is-recording")},xe=C=>{c.classList.toggle("is-active",C==="mic"),h.classList.toggle("is-active",C==="upload"),c.setAttribute("aria-selected",String(C==="mic")),h.setAttribute("aria-selected",String(C==="upload")),p.hidden=C!=="mic",v.hidden=C!=="upload",C==="upload"&&se()};c.addEventListener("click",()=>xe("mic")),h.addEventListener("click",()=>xe("upload")),i.querySelector("#collect-back-map").addEventListener("click",()=>N("map")),i.querySelector("#btn-cancel-collect").addEventListener("click",()=>N("map")),k.addEventListener("click",async()=>{if(q.hidden=!0,!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder>"u"){q.hidden=!1,q.textContent="当前浏览器或非 HTTPS 环境不支持麦克风录制，请切换至右侧「上传本地音频」。";return}try{se(),u=await navigator.mediaDevices.getUserMedia({audio:!0});const C=[];s=new MediaRecorder(u),s.ondataavailable=R=>{R.data.size>0&&C.push(R.data)},s.onstop=()=>{const R=new Blob(C,{type:s?.mimeType||"audio/webm"});R.size>0&&(me(R),y.textContent="录制完成 · 可在下方试听或填写档案",T.hidden=!1),se(),k.disabled=!1,M.disabled=!0};const P=window.AudioContext||window.webkitAudioContext;l=new P;const K=l.createMediaStreamSource(u),Y=l.createAnalyser();Y.fftSize=256,K.connect(Y);const j=new Uint8Array(Y.frequencyBinCount),H=()=>{Y.getByteFrequencyData(j);const R=j.reduce((ee,X)=>ee+X,0)/j.length;S.style.width=`${Math.min(100,Math.round(R/120*100))}%`,m=window.requestAnimationFrame(H)};H(),s.start(),g=Date.now(),w.classList.add("is-recording"),y.textContent="正在采集现场环境声…",k.disabled=!0,M.disabled=!1,T.hidden=!0,f=window.setInterval(()=>{const R=(Date.now()-g)/1e3;x.textContent=`${Math.min(be,R).toFixed(1)}s / ${be.toFixed(1)}s`,R>=be&&s?.stop()},100)}catch(C){se(),q.hidden=!1,q.textContent=C instanceof DOMException&&C.name==="NotAllowedError"?"麦克风权限被拒绝。请在浏览器地址栏允许麦克风权限，或直接切换「上传本地音频」。":"未检测到可用麦克风设备，建议切换「上传本地音频」导入已有录音。"}}),M.addEventListener("click",()=>{s&&s.state==="recording"&&s.stop()}),T.addEventListener("click",()=>{me(null),x.textContent="00.0s / 20.0s",y.textContent="准备就绪 · 点击开始采集环境声",T.hidden=!0});const ke=C=>{if(B.hidden=!0,!!C){if(!C.type.startsWith("audio/")){B.hidden=!1,B.textContent=`不支持的文件类型（${C.name}），请选择 MP3 / WAV / OGG / M4A / WebM 音频文件。`;return}if(C.size>it){B.hidden=!1,B.textContent=`音频文件超过 12 MB 上限（当前 ${(C.size/1024/1024).toFixed(1)} MB），请裁剪为 30 秒以内短循环片段。`;return}F.textContent=`已载入：${C.name} (${(C.size/1024).toFixed(0)} KB)`,me(C),A("音频载入成功，可先试听再钉上地图","success")}};return E.addEventListener("change",()=>{ke(E.files?.[0]),E.value=""}),L.addEventListener("dragover",C=>{C.preventDefault(),L.classList.add("is-drag")}),L.addEventListener("dragleave",()=>L.classList.remove("is-drag")),L.addEventListener("drop",C=>{C.preventDefault(),L.classList.remove("is-drag"),ke(C.dataTransfer?.files?.[0])}),ne.addEventListener("click",C=>{const P=ne.getBoundingClientRect();e=Math.max(40,Math.min(920,Math.round((C.clientX-P.left)/P.width*960))),a=Math.max(40,Math.min(520,Math.round((C.clientY-P.top)/P.height*560))),ae.setAttribute("transform",`translate(${e}, ${a})`),ie.textContent=de(e,a)}),i.querySelector("#collect-meta-form").addEventListener("submit",async C=>{if(C.preventDefault(),z.hidden=!0,!t){z.hidden=!1,z.textContent="请先完成麦克风录音或上传一段音频文件。";return}const P=i.querySelector("#f-title").value.trim(),K=i.querySelector("#f-location").value.trim(),Y=i.querySelector("#f-weather").value,j=i.querySelector("#f-time").value.trim()||o,H=i.querySelector("#f-memory").value.trim()||`收录于 ${K} 的一段城市生活声景记忆。`;D.disabled=!0,D.textContent="正在写入声景档案…";try{await b.addCustomTrack({name:P,shortName:P.slice(0,6),location:K,weather:Y,timeOfDay:j,story:H,mapX:e,mapY:a},t),A(`已将「${P}」钉上声景地图并加入混音！`,"success"),N("map")}catch(R){z.hidden=!1,z.textContent=R instanceof Error?R.message:"保存失败，请检查浏览器存储权限。",D.disabled=!1,D.textContent="📍 钉上地图并加入混音"}}),()=>{se(),r&&URL.revokeObjectURL(r)}}let Z=null;function Le(){const{route:i,params:n}=Fe(window.location.hash),e=document.getElementById("route-outlet");if(e){switch(Z&&(Z(),Z=null),document.querySelectorAll("[data-route-link]").forEach(a=>{const t=a.dataset.routeLink===i;a.classList.toggle("is-active",t),a.setAttribute("aria-current",t?"page":"false")}),e.classList.remove("route-enter"),e.offsetWidth,e.classList.add("route-enter"),i){case"map":Z=Ze(e);break;case"mixer":Z=et(e,n);break;case"scenes":Z=nt(e);break;case"focus":Z=st(e);break;case"collect":Z=rt(e,n);break}window.scrollTo({top:0,behavior:"instant"})}}function Ee(){const i=b.getActiveTracks().length,n=document.getElementById("nav-mixer-badge");n&&(n.textContent=String(i),n.hidden=i===0);const e=document.getElementById("btn-theme-toggle");e&&(e.textContent=b.theme==="dark"?"☀️":"🌙",e.title=b.theme==="dark"?"切换至晨雾亮色主题":"切换至夜幕暗色主题")}async function ot(){await b.initAsync();const i=document.getElementById("global-audio-dock");i&&Xe(i),b.subscribe(Ee),Ee(),document.getElementById("btn-theme-toggle")?.addEventListener("click",()=>{b.applyTheme(b.theme==="dark"?"light":"dark")}),window.addEventListener("hashchange",Le),document.addEventListener("keydown",n=>{const e=(document.activeElement?.tagName||"").toUpperCase();if(e==="INPUT"||e==="TEXTAREA"||e==="SELECT")return;if(n.code==="Space"){n.preventDefault(),b.toggleMuteOrStartDefault();return}const a={1:"map",2:"mixer",3:"scenes",4:"focus",5:"collect"};a[n.key]&&!n.metaKey&&!n.ctrlKey&&!n.altKey&&N(a[n.key])}),window.location.hash?Le():window.location.hash="#/map"}ot();

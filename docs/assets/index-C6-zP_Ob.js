(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))a(t);new MutationObserver(t=>{for(const r of t)if(r.type==="childList")for(const i of r.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&a(i)}).observe(document,{childList:!0,subtree:!0});function e(t){const r={};return t.integrity&&(r.integrity=t.integrity),t.referrerPolicy&&(r.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?r.credentials="include":t.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function a(t){if(t.ep)return;t.ep=!0;const r=e(t);fetch(t.href,r)}})();const Fe=new Set(["map","mixer","scenes","focus","collect"]);function Ne(s=window.location.hash){const n=s.replace(/^#\/?/,"").trim(),[e,a=""]=n.split("?"),t=(e||"map").toLowerCase();return{route:Fe.has(t)?t:"map",params:new URLSearchParams(a)}}function P(s,n){const e=new URLSearchParams;n&&Object.entries(n).forEach(([r,i])=>{e.set(r,String(i))});const a=e.toString(),t=`#/${s}${a?`?${a}`:""}`;window.location.hash!==t?window.location.hash=t:window.dispatchEvent(new HashChangeEvent("hashchange"))}function Be(s,n){const e=new URL(window.location.href);e.search="";const a=n?new URLSearchParams(n).toString():"";return e.hash=`#/${s}${a?`?${a}`:""}`,e.toString()}class _e{ctx=null;masterBus=null;warmthFilter=null;dryGain=null;reverbConvolver=null;wetGain=null;masterGain=null;muteGain=null;compressor=null;analyser=null;noiseBuffers=null;tracks=new Map;customBuffers=new Map;customSources=new Map;masterVolume=.8;warmthAmount=0;reverbAmount=.18;isMuted=!1;timeDomainBuffer=null;frequencyBuffer=null;async ensureContext(){if(!this.ctx){const n=window.AudioContext||window.webkitAudioContext;if(!n)throw new Error("当前浏览器不支持 Web Audio API，请更换现代浏览器体验");this.ctx=new n,this.masterBus=this.ctx.createGain(),this.masterBus.gain.value=1,this.warmthFilter=this.ctx.createBiquadFilter(),this.warmthFilter.type="lowpass",this.warmthFilter.frequency.value=this._warmthToHz(this.warmthAmount),this.warmthFilter.Q.value=.65,this.dryGain=this.ctx.createGain(),this.dryGain.gain.value=1-this.reverbAmount*.25,this.reverbConvolver=this.ctx.createConvolver(),this.reverbConvolver.buffer=this._createReverbImpulse(this.ctx,2.2,2.8),this.wetGain=this.ctx.createGain(),this.wetGain.gain.value=this.reverbAmount*.55,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.masterVolume,this.muteGain=this.ctx.createGain(),this.muteGain.gain.value=this.isMuted?0:1,this.compressor=this.ctx.createDynamicsCompressor(),this.compressor.threshold.value=-14,this.compressor.knee.value=18,this.compressor.ratio.value=3.5,this.compressor.attack.value=.008,this.compressor.release.value=.22,this.analyser=this.ctx.createAnalyser(),this.analyser.fftSize=2048,this.analyser.smoothingTimeConstant=.82,this.masterBus.connect(this.warmthFilter),this.warmthFilter.connect(this.dryGain),this.dryGain.connect(this.masterGain),this.warmthFilter.connect(this.reverbConvolver),this.reverbConvolver.connect(this.wetGain),this.wetGain.connect(this.masterGain),this.masterGain.connect(this.muteGain),this.muteGain.connect(this.compressor),this.compressor.connect(this.analyser),this.analyser.connect(this.ctx.destination),this.timeDomainBuffer=new Uint8Array(new ArrayBuffer(this.analyser.fftSize)),this.frequencyBuffer=new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount)),this.noiseBuffers=this._createNoiseBuffers(this.ctx)}return this.ctx.state==="suspended"&&await this.ctx.resume(),this.ctx}_createReverbImpulse(n,e,a){const t=Math.floor(n.sampleRate*e),r=n.createBuffer(2,t,n.sampleRate);for(let i=0;i<2;i++){const o=r.getChannelData(i);for(let u=0;u<t;u++){const p=Math.pow(1-u/t,a);o[u]=(Math.random()*2-1)*p*.45}}return r}_warmthToHz(n){const e=Math.max(0,Math.min(1,n));return Math.round(18e3*Math.pow(1500/18e3,e))}_createNoiseBuffers(n){const e=n.sampleRate,t=e*5,r=Math.floor(e*.15),i=h=>{const d=n.createBuffer(2,t,e);for(let m=0;m<2;m++){const c=d.getChannelData(m);h(c,t);for(let l=0;l<r;l++){const v=l/r,b=t-r+l;c[b]=c[b]*(1-v)+c[l]*v}}return d},o=i((h,d)=>{for(let m=0;m<d;m++)h[m]=Math.random()*2-1}),u=i((h,d)=>{let m=0,c=0,l=0,v=0,b=0,y=0,T=0;for(let x=0;x<d;x++){const w=Math.random()*2-1;m=.99886*m+w*.0555179,c=.99332*c+w*.0750759,l=.969*l+w*.153852,v=.8665*v+w*.3104856,b=.55*b+w*.5329522,y=-.7616*y-w*.016898;const k=(m+c+l+v+b+y+T+w*.5362)*.11;T=w*.115926,h[x]=Math.max(-1,Math.min(1,k))}}),p=i((h,d)=>{let m=0;for(let c=0;c<d;c++){const l=Math.random()*2-1;m=(m+.02*l)/1.02,h[c]=Math.max(-1,Math.min(1,m*3.2))}});return{white:o,pink:u,brown:p}}_loopNoise(n,e=1){const t=this.ctx.createBufferSource();return t.buffer=this.noiseBuffers[n],t.loop=!0,t.playbackRate.value=e,t}_createPanner(n=0){if(!this.ctx||typeof this.ctx.createStereoPanner!="function")return null;const e=this.ctx.createStereoPanner();return e.pan.value=Math.max(-1,Math.min(1,n)),e}registerCustomAudio(n,e){this.customSources.set(n,e),this.customBuffers.delete(n)}removeCustomTrack(n){this.stopTrack(n),this.customSources.delete(n),this.customBuffers.delete(n)}async _getCustomBuffer(n){const e=this.customBuffers.get(n);if(e)return e;const a=this.customSources.get(n);if(!a)throw new Error(`找不到自定义音频资源：${n}`);const t=await this.ensureContext();let r;a instanceof Blob?r=await a.arrayBuffer():r=await(await fetch(a)).arrayBuffer();const i=await t.decodeAudioData(r.slice(0));return this.customBuffers.set(n,i),i}async setTrackState(n,e,a=.6,t=0){const r=Math.max(0,Math.min(1,Number(a)||0)),i=Math.max(-1,Math.min(1,Number(t)||0));if(!e||r<=.001){this.stopTrack(n);return}const o=await this.ensureContext();this.masterGain&&this.masterGain.gain.value<.005&&this.masterVolume>0&&(this.masterGain.gain.cancelScheduledValues(o.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,o.currentTime,.12));const u=this.tracks.get(n);if(u&&u.active){u.volume=r,u.pan=i,u.gainNode.gain.setTargetAtTime(r,o.currentTime,.08),u.panNode&&u.panNode.pan.setTargetAtTime(i,o.currentTime,.08);return}const p=o.createGain();p.gain.setValueAtTime(1e-4,o.currentTime);const h=this._createPanner(i);h?(p.connect(h),h.connect(this.masterBus)):p.connect(this.masterBus);let d=null;if(this.customSources.has(n)?d=await this._buildCustomTrack(n,p):d=this._buildProceduralTrack(n,p),!d){p.disconnect(),h?.disconnect();return}p.gain.setTargetAtTime(r,o.currentTime,.24),this.tracks.set(n,{active:!0,volume:r,pan:i,gainNode:p,panNode:h,stopFn:d})}setTrackPan(n,e){const a=this.tracks.get(n);if(!a||!this.ctx)return;const t=Math.max(-1,Math.min(1,e));a.pan=t,a.panNode&&a.panNode.pan.setTargetAtTime(t,this.ctx.currentTime,.06)}stopTrack(n){const e=this.tracks.get(n);if(!e)return;this.tracks.delete(n);const{gainNode:a,panNode:t,stopFn:r}=e;if(this.ctx){const i=this.ctx.currentTime;try{a.gain.cancelScheduledValues(i),a.gain.setTargetAtTime(1e-4,i,.11)}catch{}window.setTimeout(()=>{try{r()}catch{}try{a.disconnect(),t?.disconnect()}catch{}},380)}else r()}stopAll(){for(const n of Array.from(this.tracks.keys()))this.stopTrack(n)}setMasterVolume(n){this.masterVolume=Math.max(0,Math.min(1,Number(n)||0)),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setTargetAtTime(this.masterVolume,this.ctx.currentTime,.06))}setWarmth(n){this.warmthAmount=Math.max(0,Math.min(1,Number(n)||0)),this.ctx&&this.warmthFilter&&this.warmthFilter.frequency.setTargetAtTime(this._warmthToHz(this.warmthAmount),this.ctx.currentTime,.12)}setReverb(n){if(this.reverbAmount=Math.max(0,Math.min(1,Number(n)||0)),this.ctx&&this.dryGain&&this.wetGain){const e=this.ctx.currentTime;this.dryGain.gain.setTargetAtTime(1-this.reverbAmount*.25,e,.1),this.wetGain.gain.setTargetAtTime(this.reverbAmount*.55,e,.1)}}setMuted(n){this.isMuted=!!n,this.ctx&&this.muteGain&&(this.muteGain.gain.cancelScheduledValues(this.ctx.currentTime),this.muteGain.gain.setTargetAtTime(this.isMuted?0:1,this.ctx.currentTime,.08))}fadeOutAndStop(n=6,e){if(!this.ctx||!this.masterGain||this.tracks.size===0){this.stopAll(),e?.();return}const a=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(a),this.masterGain.gain.setValueAtTime(Math.max(.001,this.masterGain.gain.value),a),this.masterGain.gain.exponentialRampToValueAtTime(1e-4,a+n),window.setTimeout(()=>{this.stopAll(),this.ctx&&this.masterGain&&(this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime),this.masterGain.gain.setValueAtTime(this.masterVolume,this.ctx.currentTime)),e?.()},n*1e3+250)}getActiveCount(){return this.tracks.size}getVisualizerData(){if(!this.analyser||!this.timeDomainBuffer||!this.frequencyBuffer)return{timeDomain:null,frequency:null,db:-1/0,rms:0};this.analyser.getByteTimeDomainData(this.timeDomainBuffer),this.analyser.getByteFrequencyData(this.frequencyBuffer);let n=0;const e=this.timeDomainBuffer.length;for(let r=0;r<e;r++){const i=(this.timeDomainBuffer[r]-128)/128;n+=i*i}const a=Math.sqrt(n/e),t=a>2e-4?20*Math.log10(a):-1/0;return{timeDomain:this.timeDomainBuffer,frequency:this.frequencyBuffer,db:t,rms:a}}async _buildCustomTrack(n,e){const a=await this._getCustomBuffer(n),t=this.ctx,r=t.createBufferSource();r.buffer=a,r.loop=!0;const i=t.createBiquadFilter();i.type="lowpass",i.frequency.value=12e3;const o=t.createGain();return o.gain.value=.85,r.connect(i),i.connect(o),o.connect(e),r.start(),()=>this._disposeNodes([r,i,o])}_buildProceduralTrack(n,e){switch(n){case"balcony-rain":return this._synthBalconyRain(e);case"breakfast-steam":return this._synthBreakfastSteam(e);case"late-subway":return this._synthLateSubway(e);case"afternoon-fan":return this._synthAfternoonFan(e);case"winter-hearth":return this._synthWinterHearth(e);case"library-clock":return this._synthLibraryClock(e);case"dusk-river":return this._synthDuskRiver(e);case"midnight-konbini":return this._synthMidnightKonbini(e);case"forest-breeze":return this._synthForestBreeze(e);case"vinyl-study":return this._synthVinylStudy(e);case"temple-chime":return this._synthTempleChime(e);case"night-cat-purr":return this._synthNightCatPurr(e);default:return null}}_synthBalconyRain(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("pink",1),o=e.createBiquadFilter();o.type="highpass",o.frequency.value=260;const u=e.createBiquadFilter();u.type="bandpass",u.frequency.value=1250,u.Q.value=.52;const p=e.createGain();p.gain.value=.34,i.connect(o),o.connect(u),u.connect(p),p.connect(n),i.start(),a.push(i,o,u,p);const h=this._loopNoise("brown",.9),d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=230;const m=e.createGain();m.gain.value=.22,h.connect(d),d.connect(m),m.connect(n),h.start(),a.push(h,d,m);const c=()=>{if(!t||!this.ctx)return;const l=e.currentTime,v=e.createOscillator(),b=e.createGain(),y=e.createBiquadFilter(),T=this._createPanner((Math.random()*2-1)*.72),x=480+Math.random()*1250;v.type="sine",v.frequency.setValueAtTime(x*1.18,l),v.frequency.exponentialRampToValueAtTime(x,l+.032),y.type="bandpass",y.frequency.value=x,y.Q.value=2.4;const w=.025+Math.random()*.055,k=.035+Math.random()*.055;b.gain.setValueAtTime(1e-4,l),b.gain.linearRampToValueAtTime(w,l+.003),b.gain.exponentialRampToValueAtTime(1e-4,l+k),v.connect(y),y.connect(b),T?(b.connect(T),T.connect(n)):b.connect(n),v.start(l),v.stop(l+k+.02),r=window.setTimeout(c,75+Math.random()*290)};return c(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthBreakfastSteam(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("pink",1.12),o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=1680,o.Q.value=.85;const u=e.createGain();u.gain.value=.19;const p=e.createOscillator();p.type="sine",p.frequency.value=.21;const h=e.createGain();h.gain.value=.065,p.connect(h),h.connect(u.gain),i.connect(o),o.connect(u),u.connect(n),i.start(),p.start(),a.push(i,o,u,p,h);const d=this._loopNoise("brown",1),m=e.createBiquadFilter();m.type="bandpass",m.frequency.value=310,m.Q.value=.75;const c=e.createGain();c.gain.value=.26,d.connect(m),m.connect(c),c.connect(n),d.start(),a.push(d,m,c);const l=(b=0)=>{if(!t||!this.ctx)return;const y=e.currentTime+b,T=2250+Math.random()*1450,x=this._createPanner((Math.random()*2-1)*.65),w=x||n;x&&x.connect(n),[1,1.52].forEach((k,g)=>{const S=e.createOscillator(),q=e.createGain();S.type="sine",S.frequency.setValueAtTime(T*k,y);const A=(g===0?.032:.015)*(.65+Math.random()*.5),$=g===0?.14:.09;q.gain.setValueAtTime(1e-4,y),q.gain.linearRampToValueAtTime(A,y+.0025),q.gain.exponentialRampToValueAtTime(1e-4,y+$),S.connect(q),q.connect(w),S.start(y),S.stop(y+$+.02)})},v=()=>{t&&(l(0),Math.random()<.42&&l(.14+Math.random()*.12),r=window.setTimeout(v,2400+Math.random()*4400))};return r=window.setTimeout(v,900),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthLateSubway(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("brown",.85),o=e.createBiquadFilter();o.type="lowpass",o.frequency.value=160,o.Q.value=1.2;const u=e.createGain();u.gain.value=.42,i.connect(o),o.connect(u),u.connect(n),i.start(),a.push(i,o,u);const p=e.createOscillator();p.type="sine",p.frequency.value=57;const h=e.createOscillator();h.type="triangle",h.frequency.value=114;const d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=180;const m=e.createGain();m.gain.value=.055,p.connect(d),h.connect(d),d.connect(m),m.connect(n),p.start(),h.start(),a.push(p,h,d,m);const c=this._loopNoise("pink",1),l=e.createBiquadFilter();l.type="bandpass",l.frequency.value=390,l.Q.value=1.25;const v=e.createOscillator();v.type="sine",v.frequency.value=.085;const b=e.createGain();b.gain.value=145,v.connect(b),b.connect(l.frequency);const y=e.createGain();y.gain.value=.16,c.connect(l),l.connect(y),y.connect(n),c.start(),v.start(),a.push(c,l,v,b,y);const T=(w,k)=>{if(!t||!this.ctx)return;const g=e.currentTime+w,S=e.createOscillator(),q=e.createGain();S.type="triangle",S.frequency.setValueAtTime(140*k,g),S.frequency.exponentialRampToValueAtTime(52*k,g+.075),q.gain.setValueAtTime(1e-4,g),q.gain.linearRampToValueAtTime(.14,g+.006),q.gain.exponentialRampToValueAtTime(1e-4,g+.09);const A=e.createBiquadFilter();A.type="lowpass",A.frequency.value=320,S.connect(A),A.connect(q),q.connect(n),S.start(g),S.stop(g+.11)},x=()=>{if(t){if(T(0,1),T(.165,.92),Math.random()<.25&&this.ctx){const w=e.currentTime,k=e.createOscillator(),g=e.createGain();k.type="sine",k.frequency.setValueAtTime(470+Math.random()*80,w),k.frequency.linearRampToValueAtTime(430+Math.random()*50,w+1.8),g.gain.setValueAtTime(1e-4,w),g.gain.linearRampToValueAtTime(.012,w+.65),g.gain.exponentialRampToValueAtTime(1e-4,w+1.85),k.connect(g),g.connect(n),k.start(w),k.stop(w+1.9)}r=window.setTimeout(x,1320+Math.random()*190)}};return x(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthAfternoonFan(n){const e=this.ctx,a=[],t=this._loopNoise("brown",1.05),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=265;const i=e.createOscillator();i.type="sine",i.frequency.value=96;const o=e.createGain();o.gain.value=.04;const u=e.createGain();u.gain.value=.34;const p=e.createOscillator();p.type="sine",p.frequency.value=5.6;const h=e.createGain();h.gain.value=.04,p.connect(h),h.connect(u.gain);const d=this._createPanner(0),m=e.createOscillator();m.type="sine",m.frequency.value=.135;const c=e.createGain();c.gain.value=.58,d&&(m.connect(c),c.connect(d.pan));const l=e.createGain();l.gain.value=.06,m.connect(l),l.connect(u.gain),t.connect(r),r.connect(u),i.connect(o),o.connect(u),d?(u.connect(d),d.connect(n),a.push(d)):u.connect(n),t.start(),i.start(),p.start(),m.start(),a.push(t,r,i,o,u,p,h,m,c,l);const v=this._loopNoise("white",1),b=e.createBiquadFilter();b.type="bandpass",b.frequency.value=4650,b.Q.value=5.2;const y=e.createBiquadFilter();y.type="bandpass",y.frequency.value=5950,y.Q.value=6;const T=e.createGain();T.gain.value=.032;const x=e.createOscillator();x.frequency.value=13.5;const w=e.createGain();w.gain.value=.011,x.connect(w),w.connect(T.gain);const k=e.createOscillator();k.frequency.value=.17;const g=e.createGain();return g.gain.value=.018,k.connect(g),g.connect(T.gain),v.connect(b),v.connect(y),b.connect(T),y.connect(T),T.connect(n),v.start(),x.start(),k.start(),a.push(v,b,y,T,x,w,k,g),()=>this._disposeNodes(a)}_synthWinterHearth(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("brown",.88),o=e.createBiquadFilter();o.type="lowpass",o.frequency.value=148;const u=e.createGain();u.gain.value=.4;const p=e.createOscillator();p.frequency.value=.48;const h=e.createGain();h.gain.value=.09,p.connect(h),h.connect(u.gain),i.connect(o),o.connect(u),u.connect(n),i.start(),p.start(),a.push(i,o,u,p,h);const d=this._loopNoise("pink",1),m=e.createBiquadFilter();m.type="bandpass",m.frequency.value=460,m.Q.value=.85;const c=e.createGain();c.gain.value=.13,d.connect(m),m.connect(c),c.connect(n),d.start(),a.push(d,m,c);const l=()=>{if(!t||!this.ctx)return;const v=e.currentTime,b=Math.random()<.22,y=e.createBufferSource();y.buffer=this.noiseBuffers.white;const T=Math.random()*3.5,x=e.createBiquadFilter();x.type="bandpass",x.frequency.value=b?650+Math.random()*450:2300+Math.random()*3200,x.Q.value=b?2.2:1.8;const w=e.createGain(),k=b?.14+Math.random()*.14:.08+Math.random()*.16,g=b?.028:.007+Math.random()*.011;w.gain.setValueAtTime(1e-4,v),w.gain.linearRampToValueAtTime(k,v+.0012),w.gain.exponentialRampToValueAtTime(1e-4,v+g);const S=this._createPanner((Math.random()*2-1)*.65);y.connect(x),x.connect(w),S?(w.connect(S),S.connect(n)):w.connect(n),y.start(v,T,g+.015),r=window.setTimeout(l,90+Math.random()*560)};return l(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthLibraryClock(n){const e=this.ctx,a=[];let t=!0,r=null,i=null,o=!0;const u=this._loopNoise("pink",.92),p=e.createBiquadFilter();p.type="lowpass",p.frequency.value=310;const h=e.createGain();h.gain.value=.075,u.connect(p),p.connect(h),h.connect(n),u.start(),a.push(u,p,h);const d=()=>{if(!t||!this.ctx)return;const c=e.currentTime,l=o?840:655;o=!o;const v=e.createBufferSource();v.buffer=this.noiseBuffers.pink;const b=e.createBiquadFilter();b.type="bandpass",b.frequency.value=l,b.Q.value=4.5;const y=e.createGain();y.gain.setValueAtTime(1e-4,c),y.gain.linearRampToValueAtTime(.22,c+.0025),y.gain.exponentialRampToValueAtTime(1e-4,c+.042);const T=e.createOscillator();T.type="sine",T.frequency.setValueAtTime(l*.95,c),T.frequency.exponentialRampToValueAtTime(l*.72,c+.032);const x=e.createGain();x.gain.setValueAtTime(1e-4,c),x.gain.linearRampToValueAtTime(.055,c+.002),x.gain.exponentialRampToValueAtTime(1e-4,c+.036);const w=this._createPanner(o?-.14:.14),k=w||n;w&&w.connect(n),v.connect(b),b.connect(y),y.connect(k),T.connect(x),x.connect(k),v.start(c,Math.random()*2.5,.06),T.start(c),T.stop(c+.05)};d(),r=window.setInterval(d,1e3);const m=()=>{if(!t||!this.ctx)return;const c=e.currentTime,l=.28+Math.random()*.16,v=e.createBufferSource();v.buffer=this.noiseBuffers.pink;const b=e.createBiquadFilter();b.type="bandpass",b.frequency.setValueAtTime(920,c),b.frequency.exponentialRampToValueAtTime(2400,c+l*.55),b.frequency.exponentialRampToValueAtTime(1100,c+l),b.Q.value=1.6;const y=e.createGain();y.gain.setValueAtTime(1e-4,c),y.gain.linearRampToValueAtTime(.11,c+l*.42),y.gain.exponentialRampToValueAtTime(1e-4,c+l);const T=this._createPanner((Math.random()*2-1)*.45);v.connect(b),b.connect(y),T?(y.connect(T),T.connect(n)):y.connect(n),v.start(c,Math.random()*2.8,l+.04),i=window.setTimeout(m,4800+Math.random()*6800)};return i=window.setTimeout(m,2600),()=>{t=!1,r&&window.clearInterval(r),i&&window.clearTimeout(i),this._disposeNodes(a)}}_synthDuskRiver(n){const e=this.ctx,a=[],t=this._loopNoise("pink",1),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=620;const i=e.createGain();i.gain.value=.24;const o=e.createOscillator();o.frequency.value=.105;const u=e.createGain();u.gain.value=380,o.connect(u),u.connect(r.frequency);const p=e.createGain();p.gain.value=.13,o.connect(p),p.connect(i.gain),t.connect(r),r.connect(i),i.connect(n),t.start(),o.start(),a.push(t,r,i,o,u,p);const h=this._loopNoise("white",.96),d=e.createBiquadFilter();d.type="bandpass",d.frequency.value=820;const m=e.createGain();m.gain.value=.065;const c=e.createOscillator();c.frequency.value=.072;const l=e.createGain();l.gain.value=.048,c.connect(l),l.connect(m.gain),h.connect(d),d.connect(m),m.connect(n),h.start(),c.start(),a.push(h,d,m,c,l);const v=this._loopNoise("brown",.8),b=e.createBiquadFilter();b.type="lowpass",b.frequency.value=135;const y=e.createGain();return y.gain.value=.2,v.connect(b),b.connect(y),y.connect(n),v.start(),a.push(v,b,y),()=>this._disposeNodes(a)}_synthMidnightKonbini(n){const e=this.ctx,a=[];let t=!0,r=null;const i=e.createBiquadFilter();i.type="lowpass",i.frequency.value=260,i.connect(n),a.push(i),[{freq:60,gain:.075,type:"sine"},{freq:120,gain:.036,type:"sine"},{freq:180,gain:.014,type:"triangle"}].forEach(m=>{const c=e.createOscillator(),l=e.createGain();c.type=m.type,c.frequency.value=m.freq,l.gain.value=m.gain,c.connect(l),l.connect(i),c.start(),a.push(c,l)});const u=this._loopNoise("pink",1),p=e.createBiquadFilter();p.type="lowpass",p.frequency.value=420;const h=e.createGain();h.gain.value=.095,u.connect(p),p.connect(h),h.connect(n),u.start(),a.push(u,p,h);const d=()=>{if(!t||!this.ctx)return;const m=e.currentTime,c=[659.25,523.25,392,523.25],l=e.createBiquadFilter();l.type="lowpass",l.frequency.value=1950;const v=this._createPanner(.28);v?(l.connect(v),v.connect(n)):l.connect(n),c.forEach((b,y)=>{const T=m+y*.27,x=e.createOscillator(),w=e.createGain();x.type="sine",x.frequency.setValueAtTime(b,T),w.gain.setValueAtTime(1e-4,T),w.gain.linearRampToValueAtTime(.036,T+.015),w.gain.exponentialRampToValueAtTime(1e-4,T+.72),x.connect(w),w.connect(l),x.start(T),x.stop(T+.78)}),r=window.setTimeout(d,11500+Math.random()*9500)};return r=window.setTimeout(d,3200),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthForestBreeze(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("pink",1.04),o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=680,o.Q.value=.7;const u=e.createGain();u.gain.value=.22;const p=e.createOscillator();p.frequency.value=.12;const h=e.createGain();h.gain.value=340,p.connect(h),h.connect(o.frequency);const d=e.createGain();d.gain.value=.09,p.connect(d),d.connect(u.gain),i.connect(o),o.connect(u),u.connect(n),i.start(),p.start(),a.push(i,o,u,p,h,d);const m=()=>{if(!t||!this.ctx)return;const c=e.currentTime,l=this._createPanner((Math.random()*2-1)*.75),v=l||n;l&&l.connect(n);const b=2400+Math.random()*900,y=Math.random()<.55?2:3;for(let T=0;T<y;T++){const x=c+T*.19,w=e.createOscillator(),k=e.createGain();w.type="sine",w.frequency.setValueAtTime(b*(1+T*.08),x),w.frequency.exponentialRampToValueAtTime(b*(1.24-T*.04),x+.08),w.frequency.exponentialRampToValueAtTime(b*.94,x+.15),k.gain.setValueAtTime(1e-4,x),k.gain.linearRampToValueAtTime(.024,x+.02),k.gain.exponentialRampToValueAtTime(1e-4,x+.16),w.connect(k),k.connect(v),w.start(x),w.stop(x+.18)}r=window.setTimeout(m,3600+Math.random()*5800)};return r=window.setTimeout(m,1400),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthVinylStudy(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("pink",.96),o=e.createBiquadFilter();o.type="highpass",o.frequency.value=950;const u=e.createBiquadFilter();u.type="lowpass",u.frequency.value=5400;const p=e.createGain();p.gain.value=.11,i.connect(o),o.connect(u),u.connect(p),p.connect(n),i.start(),a.push(i,o,u,p);const h=this._loopNoise("brown",.72),d=e.createBiquadFilter();d.type="lowpass",d.frequency.value=95;const m=e.createGain();m.gain.value=.24,h.connect(d),d.connect(m),m.connect(n),h.start(),a.push(h,d,m);const c=()=>{if(!t||!this.ctx)return;const l=e.currentTime,v=e.createBufferSource();v.buffer=this.noiseBuffers.white;const b=e.createBiquadFilter();b.type="bandpass",b.frequency.value=2800+Math.random()*2400,b.Q.value=2;const y=e.createGain(),T=.045+Math.random()*.075;y.gain.setValueAtTime(1e-4,l),y.gain.linearRampToValueAtTime(T,l+.001),y.gain.exponentialRampToValueAtTime(1e-4,l+.006),v.connect(b),b.connect(y),y.connect(n),v.start(l,Math.random()*4,.01),r=window.setTimeout(c,140+Math.random()*680)};return c(),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthTempleChime(n){const e=this.ctx,a=[];let t=!0,r=null;const i=this._loopNoise("pink",.94),o=e.createBiquadFilter();o.type="bandpass",o.frequency.value=520,o.Q.value=.65;const u=e.createGain();u.gain.value=.14,i.connect(o),o.connect(u),u.connect(n),i.start(),a.push(i,o,u);const p=[293.66,329.63,392,440,493.88,587.33],h=()=>{if(!t||!this.ctx)return;const d=e.currentTime,m=p[Math.floor(Math.random()*p.length)],c=this._createPanner((Math.random()*2-1)*.55),l=c||n;c&&c.connect(n),[{ratio:1,gain:.055,decay:3.4},{ratio:2.02,gain:.022,decay:2.1},{ratio:3.16,gain:.01,decay:1.3}].forEach(v=>{const b=e.createOscillator(),y=e.createGain();b.type="sine",b.frequency.setValueAtTime(m*v.ratio,d),y.gain.setValueAtTime(1e-4,d),y.gain.linearRampToValueAtTime(v.gain,d+.012),y.gain.exponentialRampToValueAtTime(1e-4,d+v.decay),b.connect(y),y.connect(l),b.start(d),b.stop(d+v.decay+.08)}),r=window.setTimeout(h,3200+Math.random()*5400)};return r=window.setTimeout(h,700),()=>{t=!1,r&&window.clearTimeout(r),this._disposeNodes(a)}}_synthNightCatPurr(n){const e=this.ctx,a=[],t=this._loopNoise("brown",.85),r=e.createBiquadFilter();r.type="lowpass",r.frequency.value=185,r.Q.value=1.4;const i=e.createOscillator();i.type="triangle",i.frequency.value=52;const o=e.createGain();o.gain.value=.09;const u=e.createGain();u.gain.value=.28;const p=e.createOscillator();p.type="sine",p.frequency.value=25.5;const h=e.createGain();h.gain.value=.16,p.connect(h),h.connect(u.gain);const d=e.createGain();d.gain.value=.55;const m=e.createOscillator();m.type="sine",m.frequency.value=.32;const c=e.createGain();c.gain.value=.36,m.connect(c),c.connect(d.gain),t.connect(r),r.connect(u),i.connect(o),o.connect(u),u.connect(d),d.connect(n),t.start(),i.start(),p.start(),m.start();const l=this._loopNoise("pink",.96),v=e.createBiquadFilter();v.type="lowpass",v.frequency.value=780;const b=e.createGain();return b.gain.value=.09,l.connect(v),v.connect(b),b.connect(n),l.start(),a.push(t,r,i,o,u,p,h,d,m,c,l,v,b),()=>this._disposeNodes(a)}_disposeNodes(n){for(const e of n){try{"stop"in e&&typeof e.stop=="function"&&e.stop()}catch{}try{e.disconnect()}catch{}}}}const re={all:{label:"全部声景",color:"var(--accent)"},nature:{label:"自然天气",color:"#0F766E"},city:{label:"城市烟火",color:"#EA580C"},indoor:{label:"室内静谧",color:"#2563EB"},custom:{label:"我的收录",color:"#7C3AED"}},ce={"balcony-rain":'<path d="M4.5 9.5a3.5 3.5 0 0 1 6.7-1.2A2.8 2.8 0 1 1 13 13.5H5.5a2.5 2.5 0 0 1-1-4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.5 15.2l-1 1.8M10 15.2l-1 1.8M13.2 15.2l-1 1.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"breakfast-steam":'<path d="M4 9.5h8.5v3.2a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 12.7V9.5Z" stroke="currentColor" stroke-width="1.45"/><path d="M12.5 10.5h1.5a1.5 1.5 0 0 1 0 3h-1.5" stroke="currentColor" stroke-width="1.45"/><path d="M6.8 6.8c0-1 .8-1.4.8-2.4M10 6.8c0-1 .8-1.4.8-2.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',"late-subway":'<rect x="4.5" y="3.5" width="9" height="10" rx="2" stroke="currentColor" stroke-width="1.45"/><path d="M4.5 8.5h9M7 11.2h.1M11 11.2h.1M6.5 13.5L5 16M11.5 13.5L13 16" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"afternoon-fan":'<circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="M9 3.6c1.5 1.2 1.8 3 0 5.4M14.2 9c-1.2 1.5-3 1.8-5.2 0M9 14.4c-1.5-1.2-1.8-3 0-5.4M3.8 9c1.2-1.5 3-1.8 5.2 0" stroke="currentColor" stroke-width="1.2"/>',"winter-hearth":'<path d="M9.4 3.2c.5 2.4-2.2 3.6-2.2 6.2 0 1.4 1 2.4 2.2 2.4s2.2-1 2.2-2.4c0-.8-.3-1.5-.8-2.1 1.8 1 2.8 2.6 2.8 4.4A4.6 4.6 0 0 1 9 16.3a4.6 4.6 0 0 1-4.6-4.6c0-3.2 2.6-5.2 5-8.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',"library-clock":'<circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.45"/><path d="M9 5.8V9l2.4 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',"dusk-river":'<path d="M2.8 7.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3M2.8 11.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',"midnight-konbini":'<path d="M3.5 7.2h11v7.3h-11V7.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M3 7.2l1.2-3h9.6l1.2 3M7.2 14.5v-4.2h3.6v4.2" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',"forest-breeze":'<path d="M9 3L4.5 10.5h9L9 3Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5L5.2 13.5h7.6L9 7.5ZM9 13.5V16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',"vinyl-study":'<circle cx="9" cy="9" r="6.2" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="9" r="2.2" stroke="currentColor" stroke-width="1.3"/><circle cx="9" cy="9" r="0.6" fill="currentColor"/>',"temple-chime":'<path d="M9 2.5v2.2M5.2 10.5C5.2 7.2 6.8 5 9 5s3.8 2.2 3.8 5.5H5.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 10.5v3.8M7.5 14.3h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',"night-cat-purr":'<path d="M4.5 7.5L5.8 3.8l2.5 2.2h1.4l2.5-2.2 1.3 3.7a4.6 4.6 0 1 1-9 0Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><circle cx="7.4" cy="9.4" r="0.7" fill="currentColor"/><circle cx="10.6" cy="9.4" r="0.7" fill="currentColor"/>',custom:'<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.45"/><circle cx="9" cy="9" r="1.8" fill="currentColor"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>'},ie=[{id:"balcony-rain",name:"阳台雨打铁皮",shortName:"阳台雨声",category:"nature",location:"梧桐老巷 · 四楼东晒台",timeOfDay:"21:40",weather:"微雨傍晚",story:"雨点落上防盗网顶的镀锌铁皮，密密匝匝又带着金属的温柔回响，让人只想倒一杯热茶留在屋檐下。",mapX:152,mapY:162,defaultVolume:.66,defaultPan:-.25,isCustom:!1},{id:"breakfast-steam",name:"早餐店蒸汽与杯盏",shortName:"早餐蒸汽",category:"city",location:"早市路口 · 阿婆豆浆铺",timeOfDay:"06:35",weather:"清晨薄雾",story:"竹笼屉掀起一团温热白雾，热豆浆冲进青花瓷碗，汤匙轻碰碗沿，是一整座旧城刚刚醒来的声音。",mapX:192,mapY:294,defaultVolume:.58,defaultPan:-.15,isCustom:!1},{id:"late-subway",name:"深夜末班地铁过弯",shortName:"末班地铁",category:"city",location:"一号线 · 高架弯道",timeOfDay:"23:48",weather:"深夜微风",story:"空荡的车厢轻轻摇晃，铁轨接缝传来稳稳的“咔哒、咔哒”，窗外掠过稀疏的路灯，心里反而踏实下来。",mapX:468,mapY:74,defaultVolume:.6,defaultPan:0,isCustom:!1},{id:"afternoon-fan",name:"午后老式风扇与蝉鸣",shortName:"老风扇蝉鸣",category:"indoor",location:"槐荫小园 · 老树屋檐",timeOfDay:"14:20",weather:"晴朗午后",story:"墨绿色摇头电扇慢悠悠地送来一阵又一阵风，窗外高枝上的蝉鸣隔着纱窗变得很轻，时光像被拉长了半拍。",mapX:446,mapY:256,defaultVolume:.56,defaultPan:.1,isCustom:!1},{id:"winter-hearth",name:"冬夜炉火噼啪",shortName:"冬夜炉火",category:"indoor",location:"青砖旧院 · 西厢暖炉",timeOfDay:"22:15",weather:"寒夜室内",story:"干透的松木在炉膛里偶尔爆出清脆的一星噼啪，火光贴着青砖墙晃动，把窗外的冷风隔在门外。",mapX:814,mapY:184,defaultVolume:.55,defaultPan:.3,isCustom:!1},{id:"library-clock",name:"图书馆翻书与旧钟",shortName:"旧馆钟摆",category:"indoor",location:"南岸旧书馆 · 二楼阅览室",timeOfDay:"16:05",weather:"静谧室内",story:"斜阳落在长木桌上，墙角老座钟以每秒一次的沉稳木质滴答守着安静，偶尔有人轻轻翻过一页纸。",mapX:654,mapY:188,defaultVolume:.52,defaultPan:.2,isCustom:!1},{id:"dusk-river",name:"黄昏江边微浪",shortName:"黄昏江浪",category:"nature",location:"清溪江岸 · 石阶渡口",timeOfDay:"18:30",weather:"市井黄昏",story:"晚霞沉入江面，微浪一排排漫过潮湿的石阶又退去，风里带着淡淡的水汽与远岸归船的余波。",mapX:266,mapY:448,defaultVolume:.58,defaultPan:-.2,isCustom:!1},{id:"midnight-konbini",name:"凌晨便利店微鸣",shortName:"凌晨便利店",category:"city",location:"十字街角 · 24H 便利店",timeOfDay:"02:15",weather:"凌晨微凉",story:"冰柜压缩机发出低沉温暖的嗡鸣，关东煮冒着细微热气，自动门偶尔轻响一声柔和风铃，迎进一位夜归人。",mapX:744,mapY:360,defaultVolume:.54,defaultPan:.25,isCustom:!1},{id:"forest-breeze",name:"槐荫林间晨风鸟鸣",shortName:"林间晨风",category:"nature",location:"槐荫小园 · 东侧林荫道",timeOfDay:"07:15",weather:"清晨微风",story:"晨风穿过浓密槐树冠沙沙作响，高枝上偶尔传来两声清亮柔和的画眉远鸣，像把整片森林搬进书桌旁。",mapX:522,mapY:312,defaultVolume:.54,defaultPan:-.1,isCustom:!1},{id:"vinyl-study",name:"旧书店黑胶底噪与雨窗",shortName:"黑胶底噪",category:"indoor",location:"旧书馆地下 · 唱片试听角",timeOfDay:"20:10",weather:"微雨室内",story:"唱针轻落黑胶沟槽，柔和的模拟炒豆声与温暖低频底噪交织，让人一秒沉入深度阅读与写作的心流。",mapX:604,mapY:404,defaultVolume:.5,defaultPan:0,isCustom:!1},{id:"temple-chime",name:"古寺檐下铜铃与远风",shortName:"檐下铜铃",category:"nature",location:"北巷古刹 · 银杏飞檐",timeOfDay:"08:20",weather:"晴朗微风",story:"晨风拂过老飞檐，青铜风铃发出清越绵长的泛音，余韵在静谧院落里缓缓散开，心也跟着沉静下来。",mapX:368,mapY:158,defaultVolume:.52,defaultPan:-.18,isCustom:!1},{id:"night-cat-purr",name:"窗台橘猫呼噜与轻雨",shortName:"橘猫呼噜",category:"indoor",location:"老巷阁楼 · 暖灯飘窗",timeOfDay:"23:05",weather:"暖灯室内",story:"蜷在毛毯上的大橘发出均匀温热的低频呼噜声，一呼一吸像一只微型白噪音发动机，把焦虑悄悄抚平。",mapX:254,mapY:196,defaultVolume:.62,defaultPan:.12,isCustom:!1}],G=[{id:"rainy-writing",name:"雨夜写稿",tag:"深度专注",desc:"阳台雨声 · 旧馆钟摆 · 微弱炉火",mix:{"balcony-rain":.68,"library-clock":.44,"winter-hearth":.28},pans:{"balcony-rain":-.35,"library-clock":.3,"winter-hearth":.15}},{id:"vinyl-deep-work",name:"黑胶自习室",tag:"深度专注",desc:"黑胶底噪 · 旧馆钟摆 · 屋檐细雨",mix:{"vinyl-study":.62,"library-clock":.42,"balcony-rain":.32},pans:{"vinyl-study":0,"library-clock":.35,"balcony-rain":-.4}},{id:"temple-zen",name:"古寺禅茶",tag:"自然放空",desc:"檐下铜铃 · 林间晨风 · 清溪江浪",mix:{"temple-chime":.56,"forest-breeze":.52,"dusk-river":.3},pans:{"temple-chime":-.25,"forest-breeze":.25,"dusk-river":0}},{id:"cat-nap-rain",name:"猫窝冬眠",tag:"助眠小憩",desc:"橘猫呼噜 · 阳台雨声 · 冬夜炉火",mix:{"night-cat-purr":.66,"balcony-rain":.46,"winter-hearth":.34},pans:{"night-cat-purr":.15,"balcony-rain":-.35,"winter-hearth":.25}},{id:"sunday-morning",name:"周日赖床",tag:"独处疗愈",desc:"早市蒸汽 · 林间晨风 · 屋檐细雨",mix:{"breakfast-steam":.56,"forest-breeze":.42,"balcony-rain":.24}},{id:"midnight-commute",name:"深夜赶路",tag:"独处疗愈",desc:"末班地铁 · 24H便利店 · 夜江微浪",mix:{"late-subway":.62,"midnight-konbini":.48,"dusk-river":.22}},{id:"forest-breath",name:"森林深呼吸",tag:"自然放空",desc:"林间晨风 · 黄昏江浪 · 远蝉微风",mix:{"forest-breeze":.68,"dusk-river":.48,"afternoon-fan":.22}},{id:"afternoon-drift",name:"午后发呆",tag:"助眠小憩",desc:"老风扇蝉鸣 · 黄昏江浪 · 翻书旧钟",mix:{"afternoon-fan":.56,"dusk-river":.52,"library-clock":.3}}];function oe(s,n){const e=31.236+(560-n)/560*.018,a=121.472+s/960*.026,t=r=>{const i=Math.floor(r),o=(r-i)*60,u=Math.floor(o),p=Math.floor((o-u)*60);return`${i}°${String(u).padStart(2,"0")}′${String(p).padStart(2,"0")}″`};return`${t(e)}N · ${t(a)}E`}function C(s,n="info"){const e=document.getElementById("toast-container");if(!e)return;const a=document.createElement("div");a.className=`toast toast-${n}`,a.textContent=s,e.appendChild(a),window.setTimeout(()=>{a.classList.add("is-leaving"),window.setTimeout(()=>a.remove(),220)},2600)}const De="LivingSoundscapeAudioDB",Ie=1,W="audio_blobs";function fe(){return new Promise((s,n)=>{if(!("indexedDB"in window)){n(new Error("当前浏览器不支持 IndexedDB"));return}const e=indexedDB.open(De,Ie);e.onupgradeneeded=()=>{const a=e.result;a.objectStoreNames.contains(W)||a.createObjectStore(W,{keyPath:"id"})},e.onsuccess=()=>s(e.result),e.onerror=()=>n(e.error)})}async function Oe(s,n){const e=await fe();await new Promise((a,t)=>{const r=e.transaction(W,"readwrite");r.objectStore(W).put({id:s,blob:n,savedAt:Date.now()}),r.oncomplete=()=>a(),r.onerror=()=>t(r.error)})}async function ze(s){try{const n=await fe();return await new Promise((e,a)=>{const r=n.transaction(W,"readonly").objectStore(W).get(s);r.onsuccess=()=>{const i=r.result;e(i?.blob??null)},r.onerror=()=>a(r.error)})}catch{return null}}async function je(s){try{const n=await fe();await new Promise((e,a)=>{const t=n.transaction(W,"readwrite");t.objectStore(W).delete(s),t.oncomplete=()=>e(),t.onerror=()=>a(t.error)})}catch{}}const Me="living_soundscape_v2",He="living_soundscape_recipes_v1";function me(){return new Date().toISOString().slice(0,10)}class We{engine=new _e;theme="light";masterVolume=.8;warmth=0;reverb=.18;focusDate=me();focusMinutesToday=0;isMuted=!1;vizMode="wave";customTracks=[];savedRecipes=[];trackStates=new Map;soloTrackId=null;activePresetId=null;selectedMapTrackId=null;timer={mode:"focus",totalSeconds:0,remainingSeconds:0,running:!1,fading:!1};timerInterval=null;timerElapsedSec=0;listeners=new Set;constructor(){this._hydratePersisted(),this._initTrackStates()}subscribe(n){return this.listeners.add(n),()=>this.listeners.delete(n)}emit(){this.listeners.forEach(n=>n())}getAllTracks(){return[...ie,...this.customTracks]}getTrackById(n){return this.getAllTracks().find(e=>e.id===n)}getTrackState(n){const e=this.trackStates.get(n);if(e)return e;const a=this.getTrackById(n),t={active:!1,volume:a?.defaultVolume??.6,pan:a?.defaultPan??0};return this.trackStates.set(n,t),t}getActiveTracks(){return this.getAllTracks().filter(n=>this.getTrackState(n.id).active)}async initAsync(){this.applyTheme(this.theme,!1),this.engine.setMasterVolume(this.masterVolume),this.engine.setWarmth(this.warmth),this.engine.setReverb(this.reverb);for(const n of this.customTracks){const e=await ze(n.id);e&&this.engine.registerCustomAudio(n.id,e)}this.emit()}applyTheme(n,e=!0){this.theme=n,document.documentElement.dataset.theme=n,this._persist(),e&&C(n==="dark"?"已切换至夜幕声场室暗色模式":"已切换至晨雾声学馆亮色模式"),this.emit()}setVizMode(n){this.vizMode=n,this.emit()}async toggleTrack(n){const e=this.getTrackState(n),a=!e.active;a&&this.soloTrackId&&this.soloTrackId!==n&&(this.soloTrackId=null),await this.setTrackVolume(n,a?Math.max(.25,e.volume):e.volume,a)}async setTrackVolume(n,e,a){const t=this.getTrackState(n),r=Math.max(0,Math.min(1,e)),i=a!==void 0?a:r>.01;t.volume=r>.01?r:t.volume,t.active=i,this.activePresetId=null;try{await this.engine.setTrackState(n,i,t.volume,t.pan)}catch(o){t.active=!1,C(o instanceof Error?o.message:"音频启动失败，请重试","error")}this.emit()}setTrackPan(n,e){const a=this.getTrackState(n);a.pan=Math.max(-1,Math.min(1,e)),this.engine.setTrackPan(n,a.pan),this.emit()}async toggleSolo(n){if(this.soloTrackId===n){this.soloTrackId=null;for(const e of this.getAllTracks()){const a=this.getTrackState(e.id);await this.engine.setTrackState(e.id,a.active,a.volume,a.pan)}C("已退出独奏模式")}else{this.soloTrackId=n;const e=this.getTrackState(n);e.active=!0;for(const t of this.getAllTracks()){const r=this.getTrackState(t.id),i=t.id===n;await this.engine.setTrackState(t.id,i,r.volume,r.pan)}const a=this.getTrackById(n);C(`正在独奏试听：${a?.name??n}`)}this.emit()}setMasterVolume(n){this.masterVolume=Math.max(0,Math.min(1,n)),this.engine.setMasterVolume(this.masterVolume),this._persist(),this.emit()}setWarmth(n){this.warmth=Math.max(0,Math.min(1,n)),this.engine.setWarmth(this.warmth),this._persist(),this.emit()}setReverb(n){this.reverb=Math.max(0,Math.min(1,n)),this.engine.setReverb(this.reverb),this._persist(),this.emit()}async applyRandomInspirationMix(){const n=ie.filter(h=>h.category==="nature"),e=ie.filter(h=>h.category==="indoor"),a=ie.filter(h=>h.category==="city"),t=h=>h[Math.floor(Math.random()*h.length)],r=[t(n),t(e),t(a)],i=[.62,.48,.34],o=[-.32,.28,0],u={},p={};r.forEach((h,d)=>{u[h.id]=i[d],p[h.id]=o[d]}),await this.applyRecipe({id:`random-${Date.now()}`,name:"随机灵感声景",tag:"灵感混音",desc:r.map(h=>h.shortName).join(" · "),mix:u,pans:p}),this.activePresetId=null,this.selectedMapTrackId=r[0].id,this.emit(),C(`🎲 随机灵感已启声：${r.map(h=>h.shortName).join(" + ")}`,"success")}async toggleMuteOrStartDefault(){if(this.getActiveTracks().length===0){await this.applyRecipe(G[0]),C(`已一键启动默认声景「${G[0].name}」`,"success");return}this.isMuted=!this.isMuted,this.engine.setMuted(this.isMuted),C(this.isMuted?"主输出已静音":"已恢复声景输出"),this.emit()}clearAllTracks(){this.soloTrackId=null,this.activePresetId=null,this.engine.stopAll(),this.trackStates.forEach(n=>{n.active=!1}),this.emit()}async applyRecipe(n){this.soloTrackId=null,this.isMuted=!1,this.engine.setMuted(!1);const e=new Set(Object.keys(n.mix));for(const a of this.getAllTracks()){const t=this.getTrackState(a.id);e.has(a.id)?(t.active=!0,t.volume=n.mix[a.id],n.pans&&typeof n.pans[a.id]=="number"&&(t.pan=n.pans[a.id]),await this.engine.setTrackState(a.id,!0,t.volume,t.pan)):t.active&&(t.active=!1,this.engine.stopTrack(a.id))}this.activePresetId=n.id,this.emit()}saveCurrentMixAsRecipe(n,e="个人配方"){const a=this.getActiveTracks();if(a.length===0)return C("请先开启至少 1 条声轨再保存配方","error"),null;const t={},r={};a.forEach(o=>{const u=this.getTrackState(o.id);t[o.id]=Math.round(u.volume*100)/100,r[o.id]=Math.round(u.pan*100)/100});const i={id:`user-recipe-${Date.now()}`,name:n.trim(),tag:e.trim()||"个人配方",desc:a.map(o=>o.shortName).slice(0,4).join(" · "),isCustom:!0,mix:t,pans:r};return this.savedRecipes.unshift(i),this.activePresetId=i.id,this._persist(),this.emit(),C(`已保存专属配方「${i.name}」`,"success"),i}deleteSavedRecipe(n){this.savedRecipes=this.savedRecipes.filter(e=>e.id!==n),this.activePresetId===n&&(this.activePresetId=null),this._persist(),this.emit(),C("已删除该专属配方")}async addCustomTrack(n,e){const a=`custom-${Date.now()}`,t={...n,id:a,category:"custom",defaultVolume:.72,defaultPan:0,isCustom:!0,createdAt:new Date().toISOString(),mimeType:e.type||"audio/webm"};await Oe(a,e),this.engine.registerCustomAudio(a,e),this.customTracks.unshift(t),this.trackStates.set(a,{active:!0,volume:.72,pan:0}),this._persist();try{await this.engine.setTrackState(a,!0,.72,0)}catch{C("录音已保存至地图，点击地标即可尝试播放")}return this.selectedMapTrackId=a,this.emit(),t}async removeCustomTrack(n){this.engine.removeCustomTrack(n),this.customTracks=this.customTracks.filter(e=>e.id!==n),this.trackStates.delete(n),this.selectedMapTrackId===n&&(this.selectedMapTrackId=null),await je(n),this._persist(),this.emit(),C("已移除该自定义声景地标")}encodeCurrentMixParam(){return this.getActiveTracks().map(e=>`${e.id}:${Math.round(this.getTrackState(e.id).volume*100)}`).join(",")}async applyMixFromParam(n){const e=n.split(",").map(t=>t.split(":")).filter(([t,r])=>t&&!Number.isNaN(Number(r)));if(e.length===0)return!1;const a={};for(const[t,r]of e)this.getTrackById(t)&&(a[t]=Math.max(.05,Math.min(1,Number(r)/100)));return Object.keys(a).length===0?!1:(await this.applyRecipe({id:"shared-mix",name:"好友分享的声景配方",tag:"分享导入",desc:"",mix:a}),!0)}startTimer(n,e="focus"){this.cancelTimer(!1);const a=Math.max(60,Math.round(n*60));this.timer={mode:e,totalSeconds:a,remainingSeconds:a,running:!0,fading:!1},this.getActiveTracks().length===0&&this.applyRecipe(G[0]),this.timerElapsedSec=0,this.timerInterval=window.setInterval(()=>{if(this.timer.running){if(this.timer.remainingSeconds=Math.max(0,this.timer.remainingSeconds-1),this.timerElapsedSec+=1,this.timerElapsedSec%60===0){const t=me();this.focusDate!==t&&(this.focusDate=t,this.focusMinutesToday=0),this.focusMinutesToday+=1,this._persist()}this.timer.remainingSeconds===7&&!this.timer.fading&&(this.timer.fading=!0,this.engine.fadeOutAndStop(6.5,()=>{this.trackStates.forEach(t=>{t.active=!1}),this.activePresetId=null,this.timer.running=!1,this.timer.fading=!1,this.timer.remainingSeconds=0,this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),C(e==="sleep"?"助眠声景已温柔淡出，晚安 🌙":"专注计时完成，声景已柔和收尾 ✨","success"),this.emit()})),this.timer.remainingSeconds===0&&!this.timer.fading&&this.cancelTimer(!1),this.emit()}},1e3),C(`已开启 ${n} 分钟${e==="sleep"?"助眠渐隐":"番茄专注"}定时`,"success"),this.emit()}cancelTimer(n=!0){this.timerInterval&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.timer={...this.timer,running:!1,fading:!1,remainingSeconds:0,totalSeconds:0},n&&C("已停止定时"),this.emit()}exportBackupJson(){return JSON.stringify({app:"living-soundscape-map",version:2,exportedAt:new Date().toISOString(),data:{theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,reverb:this.reverb,savedRecipes:this.savedRecipes}},null,2)}importBackupJson(n){const e=JSON.parse(n),a=e.data??e;if(!a||typeof a!="object")throw new Error("备份格式不正确");Array.isArray(a.savedRecipes)&&(this.savedRecipes=a.savedRecipes),(a.theme==="light"||a.theme==="dark")&&this.applyTheme(a.theme,!1),typeof a.masterVolume=="number"&&this.setMasterVolume(a.masterVolume),typeof a.warmth=="number"&&this.setWarmth(a.warmth),typeof a.reverb=="number"&&this.setReverb(a.reverb),this._persist(),this.emit()}_initTrackStates(){for(const n of this.getAllTracks())this.trackStates.has(n.id)||this.trackStates.set(n.id,{active:!1,volume:n.defaultVolume,pan:n.defaultPan})}_hydratePersisted(){try{const n=localStorage.getItem(Me);if(n){const a=JSON.parse(n);this.theme=a.theme==="dark"?"dark":"light",this.masterVolume=typeof a.masterVolume=="number"?a.masterVolume:.8,this.warmth=typeof a.warmth=="number"?a.warmth:0,this.reverb=typeof a.reverb=="number"?a.reverb:.18;const t=me();a.focusDate===t&&typeof a.focusMinutesToday=="number"&&(this.focusDate=t,this.focusMinutesToday=a.focusMinutesToday),this.savedRecipes=Array.isArray(a.savedRecipes)?a.savedRecipes:[],this.customTracks=Array.isArray(a.customTracks)?a.customTracks:[];return}const e=localStorage.getItem(He);if(e){const a=JSON.parse(e);Array.isArray(a)&&(this.savedRecipes=a.map(t=>({...t,tag:t.tag||"个人配方",isCustom:!0})))}}catch{}}_persist(){const n={theme:this.theme,masterVolume:this.masterVolume,warmth:this.warmth,reverb:this.reverb,focusDate:this.focusDate,focusMinutesToday:this.focusMinutesToday,savedRecipes:this.savedRecipes,customTracks:this.customTracks};try{localStorage.setItem(Me,JSON.stringify(n))}catch{}}}const f=new We;function Ue(s){const n=Math.floor(s/60),e=s%60;return`${String(n).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function Ye(s){s.innerHTML=`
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
  `;const n=s.querySelector("#dock-play-btn"),e=s.querySelector("#dock-play-icon"),a=s.querySelector("#dock-led"),t=s.querySelector("#dock-title"),r=s.querySelector("#dock-active-pills"),i=s.querySelector("#dock-vol-slider"),o=s.querySelector("#dock-vol-readout"),u=s.querySelector("#dock-timer-pill"),p=s.querySelector("#dock-timer-text"),h=s.querySelector("#dock-mixer-btn"),d=s.querySelector("#dock-clear-btn");n.addEventListener("click",()=>{f.toggleMuteOrStartDefault()}),i.addEventListener("input",()=>{f.setMasterVolume(Number(i.value)/100)}),u.addEventListener("click",()=>P("focus")),h.addEventListener("click",()=>P("mixer")),d.addEventListener("click",()=>f.clearAllTracks());const m=()=>{const c=f.getActiveTracks(),l=c.length>0&&!f.isMuted;a.classList.toggle("is-live",l),n.classList.toggle("is-live",l),e.textContent=l?"❚❚":"▶",c.length===0?(t.textContent="声场待机中",r.textContent="点选地图地标、场景配方或按 Space 一键启声"):f.isMuted?(t.textContent=`已静音 · ${c.length} 轨待命`,r.textContent=c.map(b=>b.shortName).join(" · ")):(t.textContent=`正在混音 · ${c.length} 轨运行`,r.textContent=c.map(b=>b.shortName).join(" · "));const v=Math.round(f.masterVolume*100);i.value=String(v),o.textContent=`${v}%`,d.disabled=c.length===0,f.timer.running?(u.hidden=!1,p.textContent=f.timer.fading?"淡出中…":Ue(f.timer.remainingSeconds)):u.hidden=!0};return m(),f.subscribe(m)}function N(s,n,e,a,t,r){const i=Math.min(r,a/2,t/2);s.beginPath(),s.moveTo(n+i,e),s.arcTo(n+a,e,n+a,e+t,i),s.arcTo(n+a,e+t,n,e+t,i),s.arcTo(n,e+t,n,e,i),s.arcTo(n,e,n+a,e,i),s.closePath()}function he(s,n,e,a=3){const t=Array.from(String(n||"")),r=[];let i="";for(const o of t){const u=i+o;if(s.measureText(u).width>e&&i){if(r.push(i),i=o,r.length>=a)break}else i=u}return i&&r.length<a&&r.push(i),r}function Xe(s){const a=document.createElement("canvas");a.width=900,a.height=1200;const t=a.getContext("2d"),r=s.theme==="dark",i=r?{bg1:"#0B1117",bg2:"#102029",card:"#131B24",cardSub:"#1B2633",ink:"#F1F5F9",muted:"#94A3B8",accent:"#2DD4BF",accentSoft:"rgba(45, 212, 191, 0.15)",live:"#FB923C",border:"rgba(255, 255, 255, 0.1)"}:{bg1:"#E6F5F3",bg2:"#EEF4FA",card:"#FFFFFF",cardSub:"#F4F7FA",ink:"#0F172A",muted:"#64748B",accent:"#0F766E",accentSoft:"#E6F7F5",live:"#EA580C",border:"#E2E8F0"},o=t.createLinearGradient(0,0,900,1200);o.addColorStop(0,i.bg1),o.addColorStop(1,i.bg2),t.fillStyle=o,t.fillRect(0,0,900,1200),t.save(),t.shadowColor=r?"rgba(0,0,0,0.5)":"rgba(15,23,42,0.10)",t.shadowBlur=36,t.shadowOffsetY=12,N(t,44,44,812,1112,30),t.fillStyle=i.card,t.fill(),t.restore(),N(t,84,84,240,40,20),t.fillStyle=i.accent,t.fill(),t.fillStyle=r?"#062825":"#FFFFFF",t.font='700 18px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText("🎧 角落留声机 · 声景明信片",102,110),t.fillStyle=i.muted,t.font='600 18px "JetBrains Mono", monospace',t.textAlign="right",t.fillText(s.coords,816,110),t.textAlign="left",N(t,84,152,732,310,22),t.fillStyle="#0D1720",t.fill();const u=46,p=672/u,h=s.title.split("").reduce((c,l)=>c+l.charCodeAt(0),0);for(let c=0;c<u;c++){const l=Math.sin(c/u*Math.PI)*(.35+.65*Math.abs(Math.sin(c*.42+h*.07)*Math.cos(c*.19))),v=Math.max(14,l*180),b=114+c*p,y=152+(310-v)/2;t.fillStyle=c%7===0?i.live:"#2DD4BF",N(t,b,y,Math.max(4,p-6),v,4),t.fill()}N(t,106,406,178,34,17),t.fillStyle="rgba(255,255,255,0.14)",t.fill(),t.fillStyle="#E2E8F0",t.font='700 16px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(`✦ ${s.badge}`,124,429),t.fillStyle=i.ink,t.font='800 38px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(he(t,s.title,732,1)[0]||s.title,84,530),t.fillStyle=i.muted,t.font='600 22px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(he(t,s.subtitle,732,1)[0]||s.subtitle,84,568),N(t,84,598,732,134,18),t.fillStyle=i.accentSoft,t.fill(),t.fillStyle=i.ink,t.font='500 22px "PingFang SC", "Noto Sans SC", sans-serif',he(t,`“${s.quote}”`,684,3).forEach((c,l)=>t.fillText(c,108,642+l*34));let m=782;return t.fillStyle=i.accent,t.font='700 22px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText("🎚️ 声场配比配方",84,m),m+=34,s.tracks.slice(0,5).forEach(c=>{N(t,84,m,732,46,12),t.fillStyle=i.cardSub,t.fill(),t.fillStyle=i.ink,t.font='700 19px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText(c.name,104,m+30);const l=330,v=380;N(t,l,m+18,v,10,5),t.fillStyle=i.border,t.fill(),N(t,l,m+18,Math.max(12,v*c.volumePct/100),10,5),t.fillStyle=i.accent,t.fill(),t.fillStyle=i.muted,t.font='700 18px "JetBrains Mono", monospace',t.textAlign="right",t.fillText(`${c.volumePct}%`,796,m+30),t.textAlign="left",m+=58}),t.strokeStyle=i.border,t.lineWidth=1.5,t.beginPath(),t.moveTo(84,1092),t.lineTo(816,1092),t.stroke(),t.fillStyle=i.muted,t.font='500 19px "PingFang SC", "Noto Sans SC", sans-serif',t.fillText("Living Soundscape Map · 纯 Web Audio 实时声景工作室",84,1132),t.fillStyle=i.accent,t.font='700 19px "JetBrains Mono", monospace',t.textAlign="right",t.fillText(new Date().toISOString().slice(0,10),816,1132),t.textAlign="left",a.toDataURL("image/png")}function ve(s){const n=Xe(s),e=document.createElement("a");e.href=n,e.download=`声景明信片-${s.title.slice(0,12)}.png`,e.click()}function j(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function qe(s){if(Math.abs(s)<.08)return"居中 C";const n=Math.round(Math.abs(s)*100);return s<0?`偏左 L${n}`:`偏右 R${n}`}function Qe(s){let n="all";s.innerHTML=`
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
          <span class="mono-tag">ARCHIVE MAP · 12 内置地标</span>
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
  `;const e=s.querySelector("#city-map-svg"),a=s.querySelector("#map-pins-layer"),t=s.querySelector("#map-coords-readout"),r=s.querySelector("#map-cat-pills"),i=s.querySelector("#map-inspector");s.querySelector("#map-go-collect").addEventListener("click",()=>{P("collect")}),s.querySelector("#map-random-mix").addEventListener("click",()=>{f.applyRandomInspirationMix()});const o=()=>{const m=f.getAllTracks();return n==="all"?m:m.filter(c=>c.category===n)},u=()=>{const m=["all","nature","city","indoor","custom"];r.innerHTML=m.map(c=>{const l=c==="all"?f.getAllTracks().length:f.getAllTracks().filter(v=>v.category===c).length;return`
          <button
            class="filter-pill ${n===c?"is-active":""}"
            data-map-cat="${c}"
            type="button"
          >${re[c].label} (${l})</button>
        `}).join("")},p=()=>{const m=o();a.innerHTML=m.map(c=>{const l=f.getTrackState(c.id),v=f.selectedMapTrackId===c.id,b=ce[c.id]||ce.custom;return`
          <g
            class="map-pin-group ${l.active?"is-active":""} ${v?"is-selected":""} ${c.isCustom?"is-custom":""}"
            transform="translate(${c.mapX}, ${c.mapY})"
            data-pin-id="${j(c.id)}"
            role="button"
            tabindex="0"
            aria-label="${j(c.name)} · ${l.active?"播放中":"未开启"}"
          >
            ${l.active?'<circle class="pin-ripple" r="18" /><circle class="pin-ripple pin-ripple-2" r="18" />':""}
            <circle class="pin-body" r="17" />
            <g transform="translate(-9, -9)" class="pin-svg-icon">${b}</g>
            <g transform="translate(0, 29)">
              <rect class="pin-label-bg" x="-42" y="-10" width="84" height="20" rx="10" />
              <text class="pin-label-txt" text-anchor="middle" y="4">${j(c.shortName)}</text>
            </g>
          </g>
        `}).join("")},h=()=>{const m=o();let c=f.selectedMapTrackId?f.getTrackById(f.selectedMapTrackId):void 0;if(c||(c=f.getActiveTracks()[0]||m[0]),!c){i.innerHTML=`
        <div class="empty-block">
          <div class="empty-icon">🎙️</div>
          <h3>还没有自定义的角落收录</h3>
          <p>点击地图任意空白处，或前往收录台录制一段属于你的生活环境声。</p>
          <button id="empty-collect-btn" class="btn btn-primary btn-sm" type="button">前往收录新声景</button>
        </div>
      `,i.querySelector("#empty-collect-btn")?.addEventListener("click",()=>P("collect"));return}const l=f.getTrackState(c.id),v=Math.round(l.volume*100),b=Math.round(l.pan*100),y=re[c.category];i.innerHTML=`
      <div class="inspector-top">
        <span class="badge-pill">${y.label}</span>
        <span class="mono-num">${j(c.timeOfDay)} · ${j(c.weather)}</span>
      </div>

      <h3 class="inspector-title">${j(c.name)}</h3>
      <div class="inspector-loc">📍 ${j(c.location)}</div>

      <blockquote class="inspector-story">“${j(c.story)}”</blockquote>

      <div class="inspector-controls">
        <div class="control-line">
          <label for="insp-vol">轨道音量</label>
          <input id="insp-vol" class="studio-slider" type="range" min="0" max="100" value="${v}" />
          <span id="insp-vol-num" class="mono-num">${v}%</span>
        </div>
        <div class="control-line">
          <label for="insp-pan">立体声像</label>
          <input id="insp-pan" class="studio-slider" type="range" min="-100" max="100" value="${b}" />
          <span id="insp-pan-num" class="mono-num">${qe(l.pan)}</span>
        </div>
      </div>

      <div class="inspector-actions">
        <button id="insp-toggle-btn" class="btn ${l.active?"btn-accent-live":"btn-primary"}" type="button">
          ${l.active?"❚❚ 暂停此声景":"▶ 开启此声景"}
        </button>
        <button id="insp-mixer-btn" class="btn btn-soft" type="button">🎚️ 去混音台</button>
        <button id="insp-postcard-btn" class="btn btn-outline btn-sm" type="button">🖼️ 存明信片</button>
        ${c.isCustom?'<button id="insp-del-btn" class="btn btn-ghost btn-sm" type="button">🗑️ 移除地标</button>':""}
      </div>

      <div class="inspector-foot-hint">
        💡 提示：多个地标可同时点亮叠加混音，或在地图空白处点击直接钉入你的新录音。
      </div>
    `;const T=c,x=c.id;i.querySelector("#insp-toggle-btn").addEventListener("click",()=>{f.toggleTrack(x)}),i.querySelector("#insp-mixer-btn").addEventListener("click",()=>{P("mixer")}),i.querySelector("#insp-postcard-btn").addEventListener("click",()=>{const w=f.getActiveTracks(),k=w.length>0?w.map(g=>({name:g.name,volumePct:Math.round(f.getTrackState(g.id).volume*100)})):[{name:T.name,volumePct:Math.round(l.volume*100)}];ve({title:T.name,subtitle:`📍 ${T.location} · ${T.timeOfDay} ${T.weather}`,coords:oe(T.mapX,T.mapY),quote:T.story,badge:re[T.category].label,tracks:k,theme:f.theme}),C(`已生成「${T.name}」高清声景明信片 PNG 🖼️`,"success")}),i.querySelector("#insp-vol").addEventListener("input",w=>{const k=Number(w.currentTarget.value);i.querySelector("#insp-vol-num").textContent=`${k}%`,f.setTrackVolume(x,k/100)}),i.querySelector("#insp-pan").addEventListener("input",w=>{const k=Number(w.currentTarget.value)/100;i.querySelector("#insp-pan-num").textContent=qe(k),f.setTrackPan(x,k)}),i.querySelector("#insp-del-btn")?.addEventListener("click",()=>{f.removeCustomTrack(x)})};r.addEventListener("click",m=>{const c=m.target.closest("[data-map-cat]");c&&(n=c.dataset.mapCat,u(),p(),h())}),e.addEventListener("mousemove",m=>{const c=e.getBoundingClientRect(),l=Math.round((m.clientX-c.left)/c.width*960),v=Math.round((m.clientY-c.top)/c.height*560);t.textContent=oe(l,v)}),e.addEventListener("click",m=>{const c=m.target.closest("[data-pin-id]");if(c){const y=c.dataset.pinId;f.selectedMapTrackId=y,f.toggleTrack(y);return}const l=e.getBoundingClientRect(),v=Math.max(40,Math.min(920,Math.round((m.clientX-l.left)/l.width*960))),b=Math.max(40,Math.min(520,Math.round((m.clientY-l.top)/l.height*560)));P("collect",{x:v,y:b})});const d=()=>{u(),p(),h()};return d(),f.subscribe(d)}function Je(s,n){let e=0,a=!0;const t=s.getContext("2d");if(!t)return()=>{};const r=()=>{if(!a)return;const i=Math.min(window.devicePixelRatio||1,2),o=s.getBoundingClientRect(),u=Math.max(240,Math.floor(o.width)),p=Math.max(88,Math.floor(o.height));(s.width!==Math.floor(u*i)||s.height!==Math.floor(p*i))&&(s.width=Math.floor(u*i),s.height=Math.floor(p*i)),t.setTransform(i,0,0,i,0,0);const d=f.theme==="dark"?"#0B1218":"#0F1A22",m="rgba(45, 212, 191, 0.12)",c="#2DD4BF",l="#FB923C";t.fillStyle=d,t.fillRect(0,0,u,p),t.strokeStyle=m,t.lineWidth=1,t.beginPath(),t.moveTo(0,p/2),t.lineTo(u,p/2);for(let x=u/6;x<u;x+=u/6)t.moveTo(x,0),t.lineTo(x,p);t.stroke();const{timeDomain:v,frequency:b,db:y}=f.engine.getVisualizerData(),T=f.getActiveTracks().length;if(n){const x=T===0||!Number.isFinite(y)?"-∞ dB":`${y.toFixed(1)} dB`;n(x)}if(T===0||f.isMuted||!v||!b)t.strokeStyle="rgba(45, 212, 191, 0.35)",t.lineWidth=1.6,t.beginPath(),t.moveTo(0,p/2),t.lineTo(u,p/2),t.stroke();else if(f.vizMode==="wave"){t.strokeStyle=c,t.lineWidth=2,t.beginPath();const x=Math.max(1,Math.floor(v.length/u));let w=0;for(let k=0;k<v.length;k+=x){const g=(v[k]-128)/128,S=p/2+g*(p*.42);w===0?t.moveTo(w,S):t.lineTo(w,S),w+=u/(v.length/x)}t.stroke()}else{const w=(u-24)/44,k=Math.floor(b.length*.48);for(let g=0;g<44;g++){const S=Math.floor(g/44*k),q=b[S]/255,A=Math.max(3,q*(p-22)),$=12+g*w,B=p-10-A;t.fillStyle=q>.72?l:c,t.fillRect($+1,B,Math.max(2,w-3),A)}}e=window.requestAnimationFrame(r)};return e=window.requestAnimationFrame(r),()=>{a=!1,window.cancelAnimationFrame(e)}}function Ze(s){let n=0,e=!0,a=0;const t=s.getContext("2d");if(!t)return()=>{};const r=()=>{if(!e)return;const i=Math.min(window.devicePixelRatio||1,2),o=260;s.width!==o*i&&(s.width=o*i,s.height=o*i),t.setTransform(i,0,0,i,0,0),t.clearRect(0,0,o,o);const{rms:u}=f.engine.getVisualizerData(),p=f.getActiveTracks().length>0&&!f.isMuted;a+=p?.018:.008;const h=o/2,d=o/2,m=p?Math.min(1,u*5.2):0,c=Math.sin(a)*7;for(let l=2;l>=0;l--){const v=58+l*24+c*(l*.45+.5)+m*18;t.beginPath(),t.arc(h,d,v,0,Math.PI*2),t.fillStyle=l===0?"rgba(20, 184, 166, 0.24)":l===1?"rgba(20, 184, 166, 0.12)":"rgba(20, 184, 166, 0.06)",t.fill()}if(f.timer.running&&f.timer.totalSeconds>0){const l=f.timer.remainingSeconds/f.timer.totalSeconds;t.beginPath(),t.arc(h,d,108,-Math.PI/2,-Math.PI/2+Math.PI*2*l),t.strokeStyle=f.timer.fading?"#FB923C":"#14B8A6",t.lineWidth=4.5,t.lineCap="round",t.stroke()}n=window.requestAnimationFrame(r)};return n=window.requestAnimationFrame(r),()=>{e=!1,window.cancelAnimationFrame(n)}}function _(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function Ke(s){if(Math.abs(s)<.08)return"C";const n=Math.round(Math.abs(s)*100);return s<0?`L${n}`:`R${n}`}function et(s,n){let e=!1;const a=n.get("mix");a&&f.applyMixFromParam(a).then(k=>{k&&C("已加载分享的专属声景混音配方 ✨","success")}),s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">多轨声学混音台</h2>
        <p class="page-desc">实时调节 12 组程序化声景与自定义录音的音量、立体声像（L/R）、空间暖度与自然混响，打造专属背景音场。</p>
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
  `;const t=s.querySelector("#mixer-scope-canvas"),r=s.querySelector("#mixer-db-readout"),i=s.querySelector("#mixer-active-count"),o=s.querySelector("#mixer-active-only-btn"),u=s.querySelector("#viz-wave-btn"),p=s.querySelector("#viz-spec-btn"),h=s.querySelector("#mixer-master-vol"),d=s.querySelector("#mixer-master-val"),m=s.querySelector("#mixer-warmth"),c=s.querySelector("#mixer-warmth-val"),l=s.querySelector("#mixer-reverb"),v=s.querySelector("#mixer-reverb-val"),b=s.querySelector("#mixer-channels-grid"),y=s.querySelector("#mixer-save-form"),T=Je(t,k=>{r.textContent=k});u.addEventListener("click",()=>f.setVizMode("wave")),p.addEventListener("click",()=>f.setVizMode("spectrum")),h.addEventListener("input",()=>{f.setMasterVolume(Number(h.value)/100)}),m.addEventListener("input",()=>{f.setWarmth(Number(m.value)/100)}),l.addEventListener("input",()=>{f.setReverb(Number(l.value)/100)}),s.querySelector("#mixer-random-btn").addEventListener("click",()=>{f.applyRandomInspirationMix()}),s.querySelector("#mixer-postcard-btn").addEventListener("click",()=>{const k=f.getActiveTracks();if(k.length===0){C("请先开启至少 1 条声轨再生成混音明信片","error");return}const g=k[0];ve({title:k.length===1?g.name:`${g.shortName} · 多轨私享混音`,subtitle:`${k.length} 轨立体声场 · 混响 ${Math.round(f.reverb*100)}%`,coords:"LIVE MIX STUDIO · 60FPS",quote:g.story,badge:"多轨混音配方",tracks:k.map(S=>({name:S.shortName,volumePct:Math.round(f.getTrackState(S.id).volume*100)})),theme:f.theme}),C("🖼️ 已生成并下载当前混音明信片 PNG","success")}),s.querySelector("#mixer-mute-btn").addEventListener("click",()=>{f.toggleMuteOrStartDefault()}),s.querySelector("#mixer-clear-btn").addEventListener("click",()=>f.clearAllTracks()),s.querySelector("#mixer-focus-btn").addEventListener("click",()=>P("focus")),s.querySelector("#mixer-share-btn").addEventListener("click",async()=>{const k=f.encodeCurrentMixParam();if(!k){C("请先开启至少 1 条声轨再生成分享链接","error");return}const g=Be("mixer",{mix:k});try{await navigator.clipboard.writeText(g),C("已复制当前混音直达链接，发给好友点开即听 🔗","success")}catch{C(g)}}),s.querySelector("#mixer-save-open").addEventListener("click",()=>{y.hidden=!y.hidden,y.hidden||s.querySelector("#mixer-recipe-name").focus()}),s.querySelector("#mixer-save-cancel").addEventListener("click",()=>{y.hidden=!0}),y.addEventListener("submit",k=>{k.preventDefault();const g=s.querySelector("#mixer-recipe-name"),S=s.querySelector("#mixer-recipe-tag");f.saveCurrentMixAsRecipe(g.value,S.value)&&(y.reset(),y.hidden=!0)});const x=()=>{const k=f.getAllTracks(),g=f.getActiveTracks();i.textContent=`${g.length} / ${k.length} 轨运行`,o.classList.toggle("is-active",e),u.classList.toggle("is-active",f.vizMode==="wave"),p.classList.toggle("is-active",f.vizMode==="spectrum");const S=Math.round(f.masterVolume*100);h.value=String(S),d.textContent=`${S}%`;const q=Math.round(f.warmth*100);m.value=String(q),c.textContent=q<15?"通透":q<60?`柔和 ${q}%`:`暖绒助眠 ${q}%`;const A=Math.round(f.reverb*100);l.value=String(A),v.textContent=A<6?"干声":A<45?`微润 ${A}%`:`大厅回响 ${A}%`;const $=e?k.filter(B=>f.getTrackState(B.id).active):k;if($.length===0){b.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0 0 12px;">当前没有运行中的声轨。可以点击下方按钮随机组合灵感，或关闭「仅看运行中」查看全部 12 轨。</p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button id="empty-random-mix" class="btn btn-primary btn-sm" type="button">🎲 随机灵感混音</button>
            <button id="empty-show-all" class="btn btn-outline btn-sm" type="button">显示全部声轨</button>
          </div>
        </div>
      `;return}b.innerHTML=$.map(B=>{const D=f.getTrackState(B.id),I=f.soloTrackId===B.id,Q=Math.round(D.volume*100),ee=Math.round(D.pan*100),J=ce[B.id]||ce.custom;return`
          <article class="surface-card channel-card ${D.active?"is-active":""}" data-channel-id="${_(B.id)}">
            <div class="channel-top">
              <button class="channel-power-btn ${D.active?"is-on":""}" data-ch-toggle="${_(B.id)}" type="button" title="开关此声轨">
                <svg viewBox="0 0 18 18" width="18" height="18" fill="none">${J}</svg>
              </button>
              <div class="channel-meta">
                <div class="channel-name-row">
                  <strong class="channel-name">${_(B.name)}</strong>
                  <span class="badge-pill badge-subtle">${re[B.category].label}</span>
                </div>
                <div class="channel-sub">${_(B.location)} · ${_(B.weather)}</div>
              </div>
              <button
                class="solo-btn ${I?"is-solo":""}"
                data-ch-solo="${_(B.id)}"
                type="button"
                title="独奏试听 Solo"
              >S</button>
            </div>

            <div class="channel-faders">
              <div class="fader-row">
                <span class="fader-tag">VOL</span>
                <input class="studio-slider" data-ch-vol="${_(B.id)}" type="range" min="0" max="100" value="${Q}" />
                <span class="mono-num fader-num">${D.active?`${Q}%`:"OFF"}</span>
              </div>
              <div class="fader-row">
                <span class="fader-tag">PAN</span>
                <input class="studio-slider slider-pan" data-ch-pan="${_(B.id)}" type="range" min="-100" max="100" value="${ee}" />
                <button
                  class="pan-reset-btn mono-num fader-num"
                  data-ch-pan-reset="${_(B.id)}"
                  type="button"
                  title="点击将声像回中 (C)"
                >${Ke(D.pan)}</button>
              </div>
            </div>
          </article>
        `}).join("")};o.addEventListener("click",()=>{e=!e,x()}),b.addEventListener("click",k=>{const g=k.target;if(g.closest("#empty-random-mix")){f.applyRandomInspirationMix();return}if(g.closest("#empty-show-all")){e=!1,x();return}const S=g.closest("[data-ch-toggle]");if(S){f.toggleTrack(S.dataset.chToggle);return}const q=g.closest("[data-ch-solo]");if(q){f.toggleSolo(q.dataset.chSolo);return}const A=g.closest("[data-ch-pan-reset]");A&&(f.setTrackPan(A.dataset.chPanReset,0),C("立体声像已回中 (C)"))}),b.addEventListener("input",k=>{const g=k.target;g.dataset.chVol?f.setTrackVolume(g.dataset.chVol,Number(g.value)/100):g.dataset.chPan&&f.setTrackPan(g.dataset.chPan,Number(g.value)/100)}),x();const w=f.subscribe(x);return()=>{T(),w()}}const tt=["全部","深度专注","自然放空","独处疗愈","助眠小憩"];function E(s){return String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function nt(s){let n="全部";s.innerHTML=`
    <div class="page-head-row">
      <div>
        <h2 class="page-title">场景配方与私人声景档案</h2>
        <p class="page-desc">一键唤醒 8 组精选城市生活瞬间，按心境筛选配方、导出声景明信片，并支持 JSON 跨设备备份。</p>
      </div>
      <div class="page-head-actions">
        <button id="scenes-export-btn" class="btn btn-outline btn-sm" type="button">💾 导出配方备份</button>
        <button id="scenes-import-btn" class="btn btn-outline btn-sm" type="button">📂 导入备份</button>
        <input id="scenes-import-file" type="file" accept="application/json" hidden />
      </div>
    </div>

    <!-- 内置 8 组精选配方 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>✨ 策展生活场景配方（8 组）</h3>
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
  `;const e=s.querySelector("#recipe-tag-filters"),a=s.querySelector("#builtin-recipes-grid"),t=s.querySelector("#user-recipes-grid"),r=s.querySelector("#custom-tracks-grid"),i=s.querySelector("#scenes-save-form"),o=s.querySelector("#scenes-import-file"),u=h=>{const d=f.activePresetId===h.id,m=Object.entries(h.mix).map(([c,l])=>{const v=f.getTrackById(c),b=Math.round(l*100);return`
          <div class="mix-bar-row">
            <span>${E(v?.shortName??c)}</span>
            <div class="mix-bar-track"><div class="mix-bar-fill" style="width:${b}%"></div></div>
            <span class="mono-num">${b}%</span>
          </div>
        `}).join("");return`
      <article class="surface-card recipe-card ${d?"is-active":""}">
        <div class="recipe-card-top">
          <span class="badge-pill">${E(h.tag||"场景")}</span>
          ${d?'<span class="live-chip">● 正在播放</span>':""}
        </div>
        <h4 class="recipe-card-title">${E(h.name)}</h4>
        <p class="recipe-card-desc">${E(h.desc)}</p>
        <div class="mix-bars">${m}</div>
        <div class="recipe-card-actions">
          <button class="btn ${d?"btn-accent-live":"btn-primary"} btn-sm" data-apply-recipe="${E(h.id)}" type="button">
            ${d?"重新加载":"▶ 一键启声"}
          </button>
          <button class="btn btn-soft btn-sm" data-share-recipe="${E(h.id)}" type="button">🔗 分享</button>
          <button class="btn btn-outline btn-sm" data-postcard-recipe="${E(h.id)}" type="button" title="导出高清声景明信片 PNG">🖼️ 明信片</button>
          ${h.isCustom?`<button class="btn btn-ghost btn-sm" data-del-recipe="${E(h.id)}" type="button">删除</button>`:""}
        </div>
      </article>
    `},p=()=>{e.innerHTML=tt.map(d=>`
        <button
          class="filter-pill ${n===d?"is-active":""}"
          data-recipe-tag="${d}"
          type="button"
        >${d}</button>
      `).join("");const h=n==="全部"?G:G.filter(d=>d.tag===n);a.innerHTML=h.map(u).join(""),f.savedRecipes.length===0?t.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">还没有保存的个人配方。去「混音台」调出你喜欢的比例，点一下「＋ 保存为配方」即可随时复用。</p>
        </div>
      `:t.innerHTML=f.savedRecipes.map(u).join(""),f.customTracks.length===0?r.innerHTML=`
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">尚未收录自定义角落声景。支持麦克风现场录制 20 秒或上传本地短音频，存入 IndexedDB 持久循环播放。</p>
        </div>
      `:r.innerHTML=f.customTracks.map(d=>{const m=f.getTrackState(d.id);return`
            <article class="surface-card recipe-card ${m.active?"is-active":""}">
              <div class="recipe-card-top">
                <span class="badge-pill">自定义收录</span>
                <span class="mono-num">${E(d.timeOfDay)} · ${E(d.weather)}</span>
              </div>
              <h4 class="recipe-card-title">${E(d.name)}</h4>
              <p class="recipe-card-desc">📍 ${E(d.location)} — ${E(d.story)}</p>
              <div class="recipe-card-actions">
                <button class="btn ${m.active?"btn-accent-live":"btn-primary"} btn-sm" data-play-custom="${E(d.id)}" type="button">
                  ${m.active?"❚❚ 暂停":"▶ 播放"}
                </button>
                <button class="btn btn-soft btn-sm" data-locate-custom="${E(d.id)}" type="button">🗺️ 地图定位</button>
                <button class="btn btn-ghost btn-sm" data-del-custom="${E(d.id)}" type="button">删除</button>
              </div>
            </article>
          `}).join("")};return s.addEventListener("click",async h=>{const d=h.target,m=d.closest("[data-recipe-tag]");if(m){n=m.dataset.recipeTag||"全部",p();return}const c=d.closest("[data-apply-recipe]");if(c){const w=c.dataset.applyRecipe,g=[...G,...f.savedRecipes].find(S=>S.id===w);g&&(await f.applyRecipe(g),C(`已唤醒场景配方「${g.name}」`,"success"));return}const l=d.closest("[data-share-recipe]");if(l){const w=l.dataset.shareRecipe,g=[...G,...f.savedRecipes].find(S=>S.id===w);if(g){const S=Object.entries(g.mix).map(([A,$])=>`${A}:${Math.round($*100)}`).join(","),q=Be("mixer",{mix:S});try{await navigator.clipboard.writeText(q),C(`已复制「${g.name}」分享链接 🔗`,"success")}catch{C(q)}}return}const v=d.closest("[data-postcard-recipe]");if(v){const w=v.dataset.postcardRecipe,g=[...G,...f.savedRecipes].find(S=>S.id===w);g&&(ve({title:g.name,subtitle:`策展生活场景配方 · ${Object.keys(g.mix).length} 轨精调`,coords:"CURATED SOUNDSCAPE RECIPE",quote:g.desc,badge:g.tag||"场景配方",tracks:Object.entries(g.mix).map(([S,q])=>({name:f.getTrackById(S)?.shortName??S,volumePct:Math.round(q*100)})),theme:f.theme}),C(`🖼️ 已下载「${g.name}」高清明信片`,"success"));return}const b=d.closest("[data-del-recipe]");if(b){f.deleteSavedRecipe(b.dataset.delRecipe);return}const y=d.closest("[data-play-custom]");if(y){await f.toggleTrack(y.dataset.playCustom);return}const T=d.closest("[data-locate-custom]");if(T){f.selectedMapTrackId=T.dataset.locateCustom,P("map");return}const x=d.closest("[data-del-custom]");x&&await f.removeCustomTrack(x.dataset.delCustom)}),s.querySelector("#scenes-save-current").addEventListener("click",()=>{i.hidden=!i.hidden}),s.querySelector("#scenes-save-cancel").addEventListener("click",()=>{i.hidden=!0}),i.addEventListener("submit",h=>{h.preventDefault();const d=s.querySelector("#scenes-recipe-name").value,m=s.querySelector("#scenes-recipe-tag").value;f.saveCurrentMixAsRecipe(d,m)&&(i.reset(),i.hidden=!0)}),s.querySelector("#scenes-go-collect").addEventListener("click",()=>P("collect")),s.querySelector("#scenes-export-btn").addEventListener("click",()=>{const h=new Blob([f.exportBackupJson()],{type:"application/json;charset=utf-8"}),d=URL.createObjectURL(h),m=document.createElement("a");m.href=d,m.download=`角落留声机-配方备份-${new Date().toISOString().slice(0,10)}.json`,m.click(),URL.revokeObjectURL(d),C("💾 已导出声景配方与偏好备份","success")}),s.querySelector("#scenes-import-btn").addEventListener("click",()=>o.click()),o.addEventListener("change",async()=>{const h=o.files?.[0];if(h)try{f.importBackupJson(await h.text()),C("📂 备份已导入恢复","success")}catch{C("备份文件格式无效，请选择本应用导出的 JSON 文件","error")}finally{o.value=""}}),p(),f.subscribe(p)}function at(s){const n=Math.floor(s/60),e=s%60;return`${String(n).padStart(2,"0")}:${String(e).padStart(2,"0")}`}function st(s){let n=f.timer.mode||"focus",e=!1,a=0,t=0;s.innerHTML=`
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
  `;const r=s.querySelector("#focus-orb-canvas"),i=s.querySelector("#focus-clock-digits"),o=s.querySelector("#focus-clock-state"),u=s.querySelector("#focus-stop-btn"),p=s.querySelector("#mode-focus-btn"),h=s.querySelector("#mode-sleep-btn"),d=s.querySelector("#focus-scene-chips"),m=s.querySelector("#focus-today-stat"),c=s.querySelector("#focus-breath-btn"),l=s.querySelector("#breath-guide-pill"),v=s.querySelector("#breath-phase-text"),b=s.querySelector("#focus-fullscreen-btn"),y=Ze(r),T=()=>{const g=(Date.now()-t)/1e3%14;if(g<4){const S=Math.ceil(4-g);v.textContent=`缓缓吸气 Inhale · ${S}s`}else if(g<8){const S=Math.ceil(8-g);v.textContent=`轻柔屏息 Hold · ${S}s`}else{const S=Math.ceil(14-g);v.textContent=`彻底呼气 Exhale · ${S}s`}};c.addEventListener("click",()=>{e=!e,c.classList.toggle("is-active",e),l.hidden=!e,e?(t=Date.now(),T(),a=window.setInterval(T,200),C("已开启 4-4-6 放松呼吸节拍 🫁")):a&&(window.clearInterval(a),a=0)});const x=()=>{const g=!!document.fullscreenElement;b.classList.toggle("is-active",g),b.textContent=g?"✕ 退出全屏":"⛶ 沉浸全屏"};b.addEventListener("click",async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{C("当前环境不支持全屏 API，可按 F11 切换","error")}}),document.addEventListener("fullscreenchange",x),p.addEventListener("click",()=>{n="focus",p.classList.add("is-active"),h.classList.remove("is-active"),f.setWarmth(.15)}),h.addEventListener("click",()=>{n="sleep",h.classList.add("is-active"),p.classList.remove("is-active"),f.setWarmth(.62),f.setReverb(.32),C("已自动柔化高频（暖绒滤镜 62% · 微润混响）🌙")}),s.querySelectorAll("[data-mins]").forEach(g=>{g.addEventListener("click",()=>{f.startTimer(Number(g.dataset.mins),n)})}),s.querySelector("#focus-custom-form").addEventListener("submit",g=>{g.preventDefault();const S=s.querySelector("#focus-custom-mins"),q=Math.max(1,Math.min(180,Number(S.value)||25));f.startTimer(q,n)}),u.addEventListener("click",()=>f.cancelTimer(!0)),d.addEventListener("click",g=>{const S=g.target.closest("[data-quick-preset]");if(!S)return;const q=G.find(A=>A.id===S.dataset.quickPreset);q&&(f.applyRecipe(q),C(`已切换声景「${q.name}」`))});const w=()=>{const g=f.timer;if(i.textContent=g.running?at(g.remainingSeconds):"00:00",u.disabled=!g.running,m.textContent=`今日已沉淀 ${f.focusMinutesToday} 分钟`,g.fading)o.textContent="结束前 7 秒 · 声景正在温柔淡出…";else if(g.running)o.textContent=g.mode==="sleep"?"助眠声场运行中 · 安心闭眼":"深度专注中 · 保持呼吸节奏";else{const S=f.getActiveTracks().length;o.textContent=S>0?`${S} 轨播放中 · 选时长定时`:"选择下方时长开启声场定时"}d.innerHTML=G.map(S=>`
      <button
        class="filter-pill ${f.activePresetId===S.id?"is-active":""}"
        data-quick-preset="${S.id}"
        type="button"
      >${S.name}</button>
    `).join("")};w(),x();const k=f.subscribe(w);return()=>{y(),k(),a&&window.clearInterval(a),document.removeEventListener("fullscreenchange",x)}}const pe=20,it=12*1024*1024;function rt(s,n){let e=Math.max(40,Math.min(920,Number(n.get("x"))||480)),a=Math.max(40,Math.min(520,Number(n.get("y"))||280)),t=null,r=null,i=null,o=null,u=null,p=0,h=0,d=0;const m=new Date,c=`${String(m.getHours()).padStart(2,"0")}:${String(m.getMinutes()).padStart(2,"0")}`;s.innerHTML=`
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
            <span id="collect-coords-text" class="mono-num">${oe(e,a)}</span>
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
              <input id="f-time" class="studio-input mono-num" type="text" value="${c}" maxlength="12" />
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
  `;const l=s.querySelector("#tab-mic"),v=s.querySelector("#tab-upload"),b=s.querySelector("#panel-mic"),y=s.querySelector("#panel-upload"),T=s.querySelector("#rec-dot"),x=s.querySelector("#rec-status"),w=s.querySelector("#rec-clock"),k=s.querySelector("#mic-meter-fill"),g=s.querySelector("#btn-rec-start"),S=s.querySelector("#btn-rec-stop"),q=s.querySelector("#btn-rec-reset"),A=s.querySelector("#rec-error-banner"),$=s.querySelector("#upload-error-banner"),B=s.querySelector("#audio-file-input"),D=s.querySelector("#upload-file-label"),I=s.querySelector("#audio-dropzone"),Q=s.querySelector("#preview-box"),ee=s.querySelector("#preview-audio"),J=s.querySelector("#preview-duration"),te=s.querySelector("#collect-waveform-canvas"),X=s.querySelector("#btn-submit-collect"),Z=s.querySelector("#form-error-banner"),be=s.querySelector("#mini-map-picker"),Le=s.querySelector("#mini-pin-marker"),Ee=s.querySelector("#collect-coords-text"),$e=async M=>{const R=window.AudioContext||window.webkitAudioContext;if(!R)return;const U=new R;try{const O=await M.arrayBuffer(),V=await U.decodeAudioData(O);J.textContent=`${V.duration.toFixed(1)}s · ${V.sampleRate/1e3}kHz`;const F=Math.min(window.devicePixelRatio||1,2),L=te.clientWidth||380,Y=60;te.width=Math.floor(L*F),te.height=Math.floor(Y*F);const z=te.getContext("2d");z.setTransform(F,0,0,F,0,0),z.clearRect(0,0,L,Y);const ue=V.getChannelData(0),ne=68,we=Math.max(1,Math.floor(ue.length/ne)),xe=Math.max(2,(L-(ne-1)*2)/ne),Re=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#0f766e";for(let ae=0;ae<ne;ae++){let se=0;const ke=ae*we,Pe=Math.min(ue.length,ke+we);for(let de=ke;de<Pe;de++){const Se=Math.abs(ue[de]);Se>se&&(se=Se)}const Te=Math.max(4,Math.min(Y-6,se*(Y-6)*1.15)),Ge=ae*(xe+2),Ve=(Y-Te)/2;z.fillStyle=Re,z.globalAlpha=.4+Math.min(.6,se*.9),z.fillRect(Ge,Ve,xe,Te)}z.globalAlpha=1}catch{J.textContent="已就绪"}finally{U.close()}},le=M=>{r&&(URL.revokeObjectURL(r),r=null),t=M,M?(r=URL.createObjectURL(M),ee.src=r,Q.hidden=!1,X.disabled=!1,$e(M)):(ee.removeAttribute("src"),J.textContent="",Q.hidden=!0,X.disabled=!0)},K=()=>{if(h&&(window.clearInterval(h),h=0),p&&(window.cancelAnimationFrame(p),p=0),i&&i.state==="recording")try{i.stop()}catch{}o?.getTracks().forEach(M=>M.stop()),o=null,u&&(u.close(),u=null),k.style.width="0%",T.classList.remove("is-recording")},ge=M=>{l.classList.toggle("is-active",M==="mic"),v.classList.toggle("is-active",M==="upload"),l.setAttribute("aria-selected",String(M==="mic")),v.setAttribute("aria-selected",String(M==="upload")),b.hidden=M!=="mic",y.hidden=M!=="upload",M==="upload"&&K()};l.addEventListener("click",()=>ge("mic")),v.addEventListener("click",()=>ge("upload")),s.querySelector("#collect-back-map").addEventListener("click",()=>P("map")),s.querySelector("#btn-cancel-collect").addEventListener("click",()=>P("map")),g.addEventListener("click",async()=>{if(A.hidden=!0,!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder>"u"){A.hidden=!1,A.textContent="当前浏览器或非 HTTPS 环境不支持麦克风录制，请切换至右侧「上传本地音频」。";return}try{K(),o=await navigator.mediaDevices.getUserMedia({audio:!0});const M=[];i=new MediaRecorder(o),i.ondataavailable=L=>{L.data.size>0&&M.push(L.data)},i.onstop=()=>{const L=new Blob(M,{type:i?.mimeType||"audio/webm"});L.size>0&&(le(L),x.textContent="录制完成 · 可在下方试听或填写档案",q.hidden=!1),K(),g.disabled=!1,S.disabled=!0};const R=window.AudioContext||window.webkitAudioContext;u=new R;const U=u.createMediaStreamSource(o),O=u.createAnalyser();O.fftSize=256,U.connect(O);const V=new Uint8Array(O.frequencyBinCount),F=()=>{O.getByteFrequencyData(V);const L=V.reduce((Y,z)=>Y+z,0)/V.length;k.style.width=`${Math.min(100,Math.round(L/120*100))}%`,p=window.requestAnimationFrame(F)};F(),i.start(),d=Date.now(),T.classList.add("is-recording"),x.textContent="正在采集现场环境声…",g.disabled=!0,S.disabled=!1,q.hidden=!0,h=window.setInterval(()=>{const L=(Date.now()-d)/1e3;w.textContent=`${Math.min(pe,L).toFixed(1)}s / ${pe.toFixed(1)}s`,L>=pe&&i?.stop()},100)}catch(M){K(),A.hidden=!1,A.textContent=M instanceof DOMException&&M.name==="NotAllowedError"?"麦克风权限被拒绝。请在浏览器地址栏允许麦克风权限，或直接切换「上传本地音频」。":"未检测到可用麦克风设备，建议切换「上传本地音频」导入已有录音。"}}),S.addEventListener("click",()=>{i&&i.state==="recording"&&i.stop()}),q.addEventListener("click",()=>{le(null),w.textContent="00.0s / 20.0s",x.textContent="准备就绪 · 点击开始采集环境声",q.hidden=!0});const ye=M=>{if($.hidden=!0,!!M){if(!M.type.startsWith("audio/")){$.hidden=!1,$.textContent=`不支持的文件类型（${M.name}），请选择 MP3 / WAV / OGG / M4A / WebM 音频文件。`;return}if(M.size>it){$.hidden=!1,$.textContent=`音频文件超过 12 MB 上限（当前 ${(M.size/1024/1024).toFixed(1)} MB），请裁剪为 30 秒以内短循环片段。`;return}D.textContent=`已载入：${M.name} (${(M.size/1024).toFixed(0)} KB)`,le(M),C("音频载入成功，可先试听再钉上地图","success")}};return B.addEventListener("change",()=>{ye(B.files?.[0]),B.value=""}),I.addEventListener("dragover",M=>{M.preventDefault(),I.classList.add("is-drag")}),I.addEventListener("dragleave",()=>I.classList.remove("is-drag")),I.addEventListener("drop",M=>{M.preventDefault(),I.classList.remove("is-drag"),ye(M.dataTransfer?.files?.[0])}),be.addEventListener("click",M=>{const R=be.getBoundingClientRect();e=Math.max(40,Math.min(920,Math.round((M.clientX-R.left)/R.width*960))),a=Math.max(40,Math.min(520,Math.round((M.clientY-R.top)/R.height*560))),Le.setAttribute("transform",`translate(${e}, ${a})`),Ee.textContent=oe(e,a)}),s.querySelector("#collect-meta-form").addEventListener("submit",async M=>{if(M.preventDefault(),Z.hidden=!0,!t){Z.hidden=!1,Z.textContent="请先完成麦克风录音或上传一段音频文件。";return}const R=s.querySelector("#f-title").value.trim(),U=s.querySelector("#f-location").value.trim(),O=s.querySelector("#f-weather").value,V=s.querySelector("#f-time").value.trim()||c,F=s.querySelector("#f-memory").value.trim()||`收录于 ${U} 的一段城市生活声景记忆。`;X.disabled=!0,X.textContent="正在写入声景档案…";try{await f.addCustomTrack({name:R,shortName:R.slice(0,6),location:U,weather:O,timeOfDay:V,story:F,mapX:e,mapY:a},t),C(`已将「${R}」钉上声景地图并加入混音！`,"success"),P("map")}catch(L){Z.hidden=!1,Z.textContent=L instanceof Error?L.message:"保存失败，请检查浏览器存储权限。",X.disabled=!1,X.textContent="📍 钉上地图并加入混音"}}),()=>{K(),r&&URL.revokeObjectURL(r)}}let H=null;function Ce(){const{route:s,params:n}=Ne(window.location.hash),e=document.getElementById("route-outlet");if(e){switch(H&&(H(),H=null),document.querySelectorAll("[data-route-link]").forEach(a=>{const t=a.dataset.routeLink===s;a.classList.toggle("is-active",t),a.setAttribute("aria-current",t?"page":"false")}),e.classList.remove("route-enter"),e.offsetWidth,e.classList.add("route-enter"),s){case"map":H=Qe(e);break;case"mixer":H=et(e,n);break;case"scenes":H=nt(e);break;case"focus":H=st(e);break;case"collect":H=rt(e,n);break}window.scrollTo({top:0,behavior:"instant"})}}function Ae(){const s=f.getActiveTracks().length,n=document.getElementById("nav-mixer-badge");n&&(n.textContent=String(s),n.hidden=s===0);const e=document.getElementById("btn-theme-toggle");e&&(e.textContent=f.theme==="dark"?"☀️":"🌙",e.title=f.theme==="dark"?"切换至晨雾亮色主题":"切换至夜幕暗色主题")}async function ct(){await f.initAsync();const s=document.getElementById("global-audio-dock");s&&Ye(s),f.subscribe(Ae),Ae(),document.getElementById("btn-theme-toggle")?.addEventListener("click",()=>{f.applyTheme(f.theme==="dark"?"light":"dark")}),window.addEventListener("hashchange",Ce),document.addEventListener("keydown",n=>{const e=(document.activeElement?.tagName||"").toUpperCase();if(e==="INPUT"||e==="TEXTAREA"||e==="SELECT")return;if(n.code==="Space"){n.preventDefault(),f.toggleMuteOrStartDefault();return}const a={1:"map",2:"mixer",3:"scenes",4:"focus",5:"collect"};a[n.key]&&!n.metaKey&&!n.ctrlKey&&!n.altKey&&P(a[n.key])}),window.location.hash?Ce():window.location.hash="#/map"}ct();

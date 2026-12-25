'use strict';
// Offline design presets: metadata only, no source images or binary assets.
const StudioPresets=(()=>{
 const frames=[
  {id:'phone',en:'Classic phone',ar:'هاتف كلاسيكي',color:'#20242e',margin:12,kind:1,border:.019,radius:.08,shadow:.012},
  {id:'tablet',en:'Tablet frame',ar:'إطار لوحي',color:'#303847',margin:12,kind:2,border:.024,radius:.045,shadow:.012},
  {id:'desktop',en:'Desktop monitor',ar:'شاشة حاسوب',color:'#20242e',margin:16,kind:3,border:.023,radius:.025,shadow:.014,stand:true},
  {id:'minimal',en:'Minimal border',ar:'إطار بسيط',color:'#ffffff',margin:10,kind:2,border:.009,radius:.015,shadow:.006},
  {id:'polaroid',en:'Instant photo',ar:'صورة فورية',color:'#f7f5ef',margin:17,kind:2,border:.032,radius:.012,shadow:.016,bottom:.065},
  {id:'gallery',en:'Gallery frame',ar:'إطار معرض',color:'#25222b',margin:16,kind:2,border:.032,radius:.008,shadow:.012,double:true},
  {id:'gold',en:'Golden edge',ar:'حواف ذهبية',color:'#c9a257',margin:14,kind:2,border:.020,radius:.025,shadow:.010,gold:true},
  {id:'float',en:'Floating card',ar:'بطاقة عائمة',color:'#ffffff',margin:15,kind:2,border:.012,radius:.045,shadow:.035}
 ];
 const byId=id=>frames.find(f=>f.id===id);
 const validFrame=id=>id==='legacy'||!!byId(id);
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const toHex=(r,g,b)=>'#'+[r,g,b].map(n=>clamp(Math.round(n),0,255).toString(16).padStart(2,'0')).join('');
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const luminance=h=>rgb(h).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const foreground=(a,b=a)=>Math.min(contrast('#000000',a),contrast('#000000',b))>=Math.min(contrast('#ffffff',a),contrast('#ffffff',b))?'#000000':'#ffffff';
 const mix=(a,b,t)=>toHex(...rgb(a).map((v,i)=>v*(1-t)+rgb(b)[i]*t));
 function extractPixels(data,width,height){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||data.length<width*height*4)return [];
  const buckets=new Map();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4,alpha=data[p+3]/255;if(alpha<.15)continue;const r=data[p],g=data[p+1],b=data[p+2],key=(r>>4)*256+(g>>4)*16+(b>>4);let v=buckets.get(key);if(!v){v={weight:0,r:0,g:0,b:0};buckets.set(key,v);}const edge=x<width*.12||x>=width*.88||y<height*.12||y>=height*.88;const weight=alpha*(edge?1.35:1);v.weight+=weight;v.r+=r*weight;v.g+=g*weight;v.b+=b*weight;}
  const bins=[...buckets.values()].sort((a,b)=>b.weight-a.weight);
  const chosen=[];for(const v of bins){const color=[v.r/v.weight,v.g/v.weight,v.b/v.weight];if(chosen.every(c=>distance(c,color)>=34))chosen.push(color);if(chosen.length===6)break;}
  return chosen.map(c=>toHex(...c));
 }
 function extractImage(img){const c=document.createElement('canvas');try{const r=Math.min(1,96/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));c.width=Math.max(1,Math.round((img.naturalWidth||img.width)*r));c.height=Math.max(1,Math.round((img.naturalHeight||img.height)*r));const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,c.width,c.height);return extractPixels(g.getImageData(0,0,c.width,c.height).data,c.width,c.height);}finally{c.width=c.height=1;}}
 function suggest(colors){if(!colors.length)return null;const primary=colors[0],secondary=colors.find(c=>distance(rgb(primary),rgb(c))>70)||mix(primary,luminance(primary)>.35?'#171522':'#ffffff',.35);const candidates=[[primary,secondary],[mix(primary,'#ffffff',.7),mix(secondary,'#ffffff',.7)],[mix(primary,'#171522',.65),mix(secondary,'#171522',.65)]];return candidates.map(([a,b])=>({a,b,ink:foreground(a,b)}));}
 function rounded(g,x,y,w,h,r){r=clamp(r,0,Math.min(w,h)/2);g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();}
 function drawFrame(g,id,color,x,y,w,h,cw,ch){
  const s=byId(id);if(!s)return false;
  const unit=Math.min(cw,ch),f=Math.max(1,unit*s.border),bottom=s.bottom?unit*s.bottom:0,r=Math.min(w,h)*s.radius;
  g.save();g.shadowColor='rgba(0,0,0,.30)';g.shadowBlur=unit*s.shadow;g.shadowOffsetY=unit*s.shadow*.45;g.fillStyle=color;rounded(g,x-f,y-f,w+2*f,h+2*f+bottom,r+f);g.fill();g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
  if(s.double||s.gold){g.strokeStyle=s.gold?mix(color,'#ffffff',.55):mix(color,'#ffffff',.35);g.lineWidth=Math.max(1,f*.20);rounded(g,x-f*.75,y-f*.75,w+1.5*f,h+1.5*f+bottom,r+f*.75);g.stroke();g.strokeStyle=mix(color,'#171522',.4);g.lineWidth=Math.max(1,f*.12);rounded(g,x-f*.25,y-f*.25,w+.5*f,h+.5*f,r+f*.25);g.stroke();}
  if(s.stand){g.fillStyle=color;g.fillRect(x+w*.44,y+h+f,w*.12,f*2);rounded(g,x+w*.26,y+h+f*3,w*.48,f*.55,f*.25);g.fill();}
  g.restore();return true;
 }
 const KEY='storefit-image-presets-v1',forbidden=new Set(['peW','peH','peText','peText2','peText3','peBgFile','peCompare']);
 function capture(fields,layers,selected,framePreset,includeText){const values={};for(const e of fields){if(!e.id||forbidden.has(e.id))continue;values[e.id]=e.type==='checkbox'?!!e.checked:String(e.value);}
  return {schema:1,values,framePreset:validFrame(framePreset)?framePreset:'legacy',includeText:!!includeText,layers:includeText?layers.map(l=>({...l,text:String(l.text??'')})):[],selected:includeText?selected:0};}
 function validState(s){return !!s&&s.schema===1&&s.values&&typeof s.values==='object'&&!Array.isArray(s.values)&&validFrame(s.framePreset)&&Array.isArray(s.layers);}
 function read(store){const raw=store.getItem(KEY);if(!raw)return [];const data=JSON.parse(raw);if(!Array.isArray(data))throw Error('Invalid preset storage');return data.filter(v=>v&&typeof v.id==='string'&&typeof v.name==='string'&&validState(v.state));}
 function put(store,name,state,replaceId=null){name=String(name).trim();if(!name||name.length>60||!validState(state))throw Error('Invalid preset');const list=read(store),existing=list.find(x=>x.id===replaceId);if(list.some(x=>x.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&x.id!==replaceId))throw Error('Duplicate preset');const item={id:existing?.id??(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)),name,state,updated:Date.now()};const next=[item,...list.filter(x=>x.id!==item.id)];store.setItem(KEY,JSON.stringify(next));return item;}
 function remove(store,id){store.setItem(KEY,JSON.stringify(read(store).filter(x=>x.id!==id)));}
 function applyFields(fields,state){if(!validState(state))throw Error('Invalid preset');for(const e of fields){if(!e.id||forbidden.has(e.id)||!Object.prototype.hasOwnProperty.call(state.values,e.id))continue;const v=state.values[e.id];if(e.type==='checkbox'){if(typeof v==='boolean')e.checked=v;}else if(e.type==='range'||e.type==='number'){const n=Number(v);if(Number.isFinite(n))e.value=String(clamp(n,Number(e.min||-1e9),Number(e.max||1e9)));}else if(e.type==='color'){if(/^#[0-9a-f]{6}$/i.test(v))e.value=v;}else if(typeof v==='string')e.value=v.slice(0,500);}}
 return {frames,byId,validFrame,extractPixels,extractImage,suggest,foreground,drawFrame,capture,validState,read,put,remove,applyFields};
})();

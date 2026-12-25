'use strict';
let photoPanel=null;
function closePhotoEditor(){if(!photoPanel)return false;photoPanel.remove();photoPanel=null;document.body.style.overflow='';$('editor').inert=false;return true;}
async function openPhotoEditor(){
 if(photoPanel||busy||!item()||['icon','feature'].includes(item().type))return;
 const a=item(),img=await decode(a.url);if(photoPanel||item()!==a)return;
 const ar=language==='ar', tr=(en,arab)=>ar?arab:en;
 const p=document.createElement('section');photoPanel=p;p.dataset.noTranslate='';
 p.style.cssText='position:fixed;inset:0;z-index:1000;background:var(--bg,#f7f7fc);color:var(--ink,#222);display:flex;flex-direction:column;overflow:auto;padding:12px;gap:10px';
 p.innerHTML='<div style="display:flex;justify-content:space-between;gap:8px"><button id="peCancel">'+tr('Cancel','إلغاء')+'</button><strong>'+tr('Screenshot editor','محرر لقطة الشاشة')+'</strong><button id="peSave">'+tr('Save','حفظ')+'</button></div><div style="flex:1;min-height:180px;display:grid;place-items:center;background:#777"><canvas id="peCanvas" style="max-width:100%;max-height:45vh;object-fit:contain"></canvas></div>';
 const controls=document.createElement('div');controls.style.cssText='display:grid;gap:8px';p.append(controls);
 const field=(id,label,type,value,extra='')=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';l.textContent=label;const el=document.createElement('input');el.id=id;el.type=type;el.value=value;if(extra){for(const [k,v] of Object.entries(extra))el[k]=v;}l.append(el);controls.append(l);return el;};
 const scale=Math.min(1,3840/Math.max(a.w,a.h));
 const w=field('peW',tr('Width','العرض'),'number',Math.round(a.w*scale),{min:1,max:3840});
 const h=field('peH',tr('Height','الارتفاع'),'number',Math.round(a.h*scale),{min:1,max:3840});
 const range=(id,en,arab,v,min,max)=>field(id,tr(en,arab),'range',v,{min,max,step:1});
 const zoom=range('peZoom','Crop zoom','تكبير القص',100,100,300), x=range('peX','Horizontal crop','القص الأفقي',50,0,100),y=range('peY','Vertical crop','القص العمودي',50,0,100);
 const pad=range('pePad','Background margin','هامش الخلفية',0,0,40),brightness=range('peBright','Brightness','السطوع',100,25,200),contrast=range('peContrast','Contrast','التباين',100,25,200),sat=range('peSat','Saturation','التشبع',100,0,200);
 const bg=field('peBg',tr('Background color','لون الخلفية'),'color','#ffffff'), text=field('peText',tr('Caption','النص'),'text',''), ink=field('peInk',tr('Text color','لون النص'),'color','#000000'), size=range('peSize','Text size','حجم النص',6,2,20),ty=range('peTY','Text position','موضع النص',10,5,95);
 const bgFile=field('peBgFile',tr('Background image','صورة الخلفية'),'file','',{accept:'image/*'});let backdrop=null;
 bgFile.onchange=async()=>{const f=bgFile.files[0];if(!f||f.size>50*1024*1024)return;const u=URL.createObjectURL(f);try{backdrop=await decode(u);draw();}catch(e){toast(tr('Cannot open background','تعذر فتح الخلفية'));}finally{URL.revokeObjectURL(u);}};
 document.body.append(p);document.body.style.overflow='hidden';$('editor').inert=true;
 const canvas=$('peCanvas');
 function renderPhoto(c,preview){const W=Math.max(1,Math.min(3840,Math.round(Number(w.value)||1))),H=Math.max(1,Math.min(3840,Math.round(Number(h.value)||1)));const r=preview?Math.min(1,850/Math.max(W,H)):1;c.width=Math.max(1,Math.round(W*r));c.height=Math.max(1,Math.round(H*r));const ctx=c.getContext('2d'),cw=c.width,ch=c.height;ctx.fillStyle=bg.value;ctx.fillRect(0,0,cw,ch);if(backdrop){const z=Math.max(cw/backdrop.width,ch/backdrop.height);ctx.drawImage(backdrop,(cw-backdrop.width*z)/2,(ch-backdrop.height*z)/2,backdrop.width*z,backdrop.height*z);}
 const m=Number(pad.value)/100,iw=cw*(1-2*m),ih=ch*(1-2*m),left=cw*m,top=ch*m,z=Math.min(iw/img.width,ih/img.height)*Number(zoom.value)/100,dw=img.width*z,dh=img.height*z;ctx.save();ctx.beginPath();ctx.rect(left,top,iw,ih);ctx.clip();ctx.filter='brightness('+brightness.value+'%) contrast('+contrast.value+'%) saturate('+sat.value+'%)';ctx.drawImage(img,left+(iw-dw)*Number(x.value)/100,top+(ih-dh)*Number(y.value)/100,dw,dh);ctx.restore();ctx.fillStyle=ink.value;ctx.font='bold '+Math.max(8,cw*Number(size.value)/100)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.value,cw/2,ch*Number(ty.value)/100,cw*.94);}
 function draw(){renderPhoto(canvas,true);}
 controls.addEventListener('input',e=>{if(e.target!==bgFile)draw();});draw();
 $('peCancel').onclick=closePhotoEditor;
 $('peSave').onclick=async()=>{const b=$('peSave');b.disabled=true;try{const c=document.createElement('canvas');renderPhoto(c,false);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error();if(photoPanel!==p||item()!==a)return;const u=URL.createObjectURL(blob);URL.revokeObjectURL(a.url);a.url=u;a.w=c.width;a.h=c.height;a.bytes=blob.size;const t=document.createElement('canvas'),r=100/Math.max(c.width,c.height);t.width=Math.max(1,c.width*r);t.height=Math.max(1,c.height*r);t.getContext('2d').drawImage(c,0,0,t.width,t.height);a.thumb=t.toDataURL();Object.assign(a,{zoom:1,x:.5,y:.5});closePhotoEditor();await select(index);}catch(e){b.disabled=false;toast(tr('Unable to save edit','تعذر حفظ التعديل'));}};
}

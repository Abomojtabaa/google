'use strict';
let photoPanel=null;
function closePhotoEditor(){if(!photoPanel)return false;photoPanel.remove();photoPanel=null;document.body.style.overflow='';$('editor').inert=false;return true;}
async function openPhotoEditor(){
 if(photoPanel||busy||!item())return;
 const a=item(),img=await decode(a.originalUrl||a.url);if(photoPanel||item()!==a)return;
 const ar=language==='ar', tr=(en,arab)=>ar?arab:en;
 const p=document.createElement('section');photoPanel=p;p.dataset.noTranslate='';
 p.style.cssText='position:fixed;inset:0;z-index:1000;background:var(--bg,#f7f7fc);color:var(--ink,#222);display:flex;flex-direction:column;overflow:auto;padding:12px;gap:10px';
 p.innerHTML='<div style="display:flex;justify-content:space-between;gap:8px"><button id="peCancel">'+tr('Cancel','إلغاء')+'</button><strong>'+tr('Design studio','استوديو التصميم')+'</strong><button id="peSave">'+tr('Save','حفظ')+'</button></div><div style="flex:1;min-height:180px;display:grid;place-items:center;background:#777"><canvas id="peCanvas" style="max-width:100%;max-height:45vh;object-fit:contain"></canvas></div>';
 const controls=document.createElement('div');controls.style.cssText='display:grid;gap:8px';p.append(controls);
 const field=(id,label,type,value,extra='')=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';l.textContent=label;const el=document.createElement('input');el.id=id;el.type=type;el.value=value;if(extra){for(const [k,v] of Object.entries(extra))el[k]=v;}l.append(el);controls.append(l);return el;};
 const scale=Math.min(1,3840/Math.max(img.width,img.height));
 const w=field('peW',tr('Width','العرض'),'number',Math.round(img.width*scale),{min:1,max:3840});
 const h=field('peH',tr('Height','الارتفاع'),'number',Math.round(img.height*scale),{min:1,max:3840});
 const range=(id,en,arab,v,min,max)=>field(id,tr(en,arab),'range',v,{min,max,step:1});
 const zoom=range('peZoom','Crop zoom','تكبير القص',100,100,300), x=range('peX','Horizontal crop','القص الأفقي',50,0,100),y=range('peY','Vertical crop','القص العمودي',50,0,100);
 const pad=range('pePad','Background margin','هامش الخلفية',0,0,40),brightness=range('peBright','Brightness','السطوع',100,25,200),contrast=range('peContrast','Contrast','التباين',100,25,200),sat=range('peSat','Saturation','التشبع',100,0,200);
 const bg=field('peBg',tr('Background color','لون الخلفية'),'color','#ffffff'), text=field('peText',tr('Caption','النص'),'text',''), ink=field('peInk',tr('Text color','لون النص'),'color','#000000'), size=range('peSize','Text size','حجم النص',6,2,20),ty=range('peTY','Text position','موضع النص',10,5,95);
 const gradient=field('peGradient',tr('Gradient background','خلفية متدرجة'),'checkbox','');
 const bg2=field('peBg2',tr('Second color','اللون الثاني'),'color','#387de8');
 const frame=field('peFrame',tr('Device frame','إطار الجهاز'),'checkbox','');
 const frameColor=field('peFrameColor',tr('Frame color','لون الإطار'),'color','#20242e');
 const caption2=field('peText2',tr('Second caption','النص الثاني'),'text','');
 const tx=range('peTX','Text horizontal position','موضع النص الأفقي',50,0,100);
 const rotation=range('peRot','Text rotation','تدوير النص',0,-180,180);
 const opacity=range('peOpacity','Text opacity','شفافية النص',100,0,100);
 const shadow=field('peShadow',tr('Text shadow','ظل النص'),'checkbox','');
 const compare=range('peCompare','Before / after','قبل وبعد',100,0,100);
 const quality=range('peQuality','JPEG quality','جودة JPEG',95,30,100);
 const jpeg=field('peJpeg',tr('Use JPEG for intermediate edit','استخدام JPEG للتعديل الوسيط'),'checkbox','');
 const removeBg=field('peRemoveBg',tr('Remove edge background (solid color)','إزالة الخلفية المتصلة بالحواف (لون موحد)'),'checkbox','');
 const tolerance=range('peTolerance','Removal tolerance','حساسية الإزالة',35,0,150);
 const imageVisible=field('peImageVisible',tr('Show image layer','إظهار طبقة الصورة'),'checkbox','',{checked:true});
 const textVisible=field('peTextVisible',tr('Show text layer','إظهار طبقة النص'),'checkbox','',{checked:true});
 const font=field('peFont',tr('Font family','نوع الخط'),'text','sans-serif');
 const outline=field('peOutline',tr('Text outline','حدود النص'),'checkbox','');
 const frameKind=field('peFrameKind',tr('Frame style: 1 phone, 2 tablet, 3 desktop','نوع الإطار: 1 هاتف، 2 لوحي، 3 حاسوب'),'number',1,{min:1,max:3});
 const transparent=field('peTransparent',tr('Transparent background (icon)','خلفية شفافة للأيقونة'),'checkbox','');
 const backgroundVisible=field('peBackgroundVisible',tr('Show background layer','إظهار طبقة الخلفية'),'checkbox','',{checked:true});
 const weight=field('peWeight',tr('Bold text','خط عريض'),'checkbox','',{checked:true});
 const text3=field('peText3',tr('Third caption','النص الثالث'),'text','');
 const textOrder=field('peTextOrder',tr('Text behind image','النص خلف الصورة'),'checkbox','');
 const bgFile=field('peBgFile',tr('Background image','صورة الخلفية'),'file','',{accept:'image/*'});let backdrop=null,backdropBlob=a.studioBackdrop||null;
 if(backdropBlob){const u=URL.createObjectURL(backdropBlob);try{backdrop=await decode(u);}finally{URL.revokeObjectURL(u);}}
 bgFile.onchange=async()=>{const f=bgFile.files[0];if(!f||f.size>50*1024*1024)return;const u=URL.createObjectURL(f);try{backdrop=await decode(u);backdropBlob=f;record();}catch(e){toast(tr('Cannot open background','تعذر فتح الخلفية'));}finally{URL.revokeObjectURL(u);}};
 document.body.append(p);document.body.style.overflow='hidden';$('editor').inert=true;
 const canvas=$('peCanvas');
 let cutCache=null,cutTolerance=-1;
 function source(){if(!removeBg.checked)return img;const limit=Number(tolerance.value);if(cutCache&&cutTolerance===limit)return cutCache;const c=document.createElement('canvas'),r=Math.min(1,2048/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*r));c.height=Math.max(1,Math.round(img.height*r));const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);const d=ctx.getImageData(0,0,c.width,c.height),p=d.data,W=c.width,H=c.height,N=W*H,seen=new Uint8Array(N),q=new Int32Array(N);let head=0,tail=0;const ref=[p[0],p[1],p[2]];function add(i){if(seen[i])return;seen[i]=1;const j=i*4;if(Math.hypot(p[j]-ref[0],p[j+1]-ref[1],p[j+2]-ref[2])<=limit){q[tail++]=i;p[j+3]=0;}}for(let x=0;x<W;x++){add(x);add((H-1)*W+x);}for(let y=0;y<H;y++){add(y*W);add(y*W+W-1);}while(head<tail){const i=q[head++],x=i%W;if(x)add(i-1);if(x<W-1)add(i+1);if(i>=W)add(i-W);if(i<N-W)add(i+W);}ctx.putImageData(d,0,0);cutCache=c;cutTolerance=limit;return c;}
 function renderPhoto(c,preview){const W=Math.max(1,Math.min(3840,Math.round(Number(w.value)||1))),H=Math.max(1,Math.min(3840,Math.round(Number(h.value)||1)));const r=preview?Math.min(1,850/Math.max(W,H)):1;c.width=Math.max(1,Math.round(W*r));c.height=Math.max(1,Math.round(H*r));const ctx=c.getContext('2d'),cw=c.width,ch=c.height;ctx.fillStyle=bg.value;if(gradient.checked){const g=ctx.createLinearGradient(0,0,cw,ch);g.addColorStop(0,bg.value);g.addColorStop(1,bg2.value);ctx.fillStyle=g;}if(backgroundVisible.checked&&!(transparent.checked&&a.type==='icon'))ctx.fillRect(0,0,cw,ch);if(backdrop&&backgroundVisible.checked){const z=Math.max(cw/backdrop.width,ch/backdrop.height);ctx.drawImage(backdrop,(cw-backdrop.width*z)/2,(ch-backdrop.height*z)/2,backdrop.width*z,backdrop.height*z);}
 const m=Number(pad.value)/100,iw=cw*(1-2*m),ih=ch*(1-2*m),left=cw*m,top=ch*m,z=Math.min(iw/img.width,ih/img.height)*Number(zoom.value)/100,dw=img.width*z,dh=img.height*z;if(frame.checked){const f=Math.max(2,Math.min(cw,ch)*.015);ctx.fillStyle=frameColor.value;const fx=left+(iw-dw)*Number(x.value)/100,fy=top+(ih-dh)*Number(y.value)/100,rad=Math.min(dw,dh)*(Number(frameKind.value)===1?.075:.025);ctx.beginPath();if(ctx.roundRect)ctx.roundRect(fx-f,fy-f,dw+2*f,dh+2*f,rad);else ctx.rect(fx-f,fy-f,dw+2*f,dh+2*f);ctx.fill();if(Number(frameKind.value)===3)ctx.fillRect(fx-dw*.04,fy+dh,dw*1.08,f*2);}ctx.save();ctx.beginPath();ctx.rect(left,top,iw,ih);ctx.clip();ctx.filter='brightness('+brightness.value+'%) contrast('+contrast.value+'%) saturate('+sat.value+'%)';if(imageVisible.checked)ctx.drawImage(source(),left+(iw-dw)*Number(x.value)/100,top+(ih-dh)*Number(y.value)/100,dw,dh);ctx.restore();ctx.fillStyle=ink.value;ctx.font=(weight.checked?'bold ':'normal ')+Math.max(8,cw*Number(size.value)/100)+'px '+(font.value||'sans-serif');ctx.textAlign='center';ctx.textBaseline='middle';ctx.save();if(textOrder.checked)ctx.globalCompositeOperation='destination-over';ctx.translate(cw*Number(tx.value)/100,ch*Number(ty.value)/100);ctx.rotate(Number(rotation.value)*Math.PI/180);ctx.globalAlpha=Number(opacity.value)/100;if(shadow.checked){ctx.shadowColor='#0008';ctx.shadowBlur=cw*.012;}if(textVisible.checked){if(outline.checked){ctx.strokeStyle=ink.value==='#000000'?'#ffffff':'#000000';ctx.lineWidth=Math.max(1,cw*.003);ctx.strokeText(text.value,0,0,cw*.94);ctx.strokeText(caption2.value,0,cw*Number(size.value)/100*1.3,cw*.94);}ctx.fillText(text.value,0,0,cw*.94);ctx.fillText(caption2.value,0,cw*Number(size.value)/100*1.3,cw*.94);ctx.fillText(text3.value,0,cw*Number(size.value)/100*2.6,cw*.94);}ctx.restore();if(preview&&Number(compare.value)<100){const z=Math.min(cw/img.width,ch/img.height);ctx.save();ctx.beginPath();ctx.rect(cw*Number(compare.value)/100,0,cw,ch);ctx.clip();ctx.fillStyle='#888';ctx.fillRect(0,0,cw,ch);ctx.drawImage(img,(cw-img.width*z)/2,(ch-img.height*z)/2,img.width*z,img.height*z);ctx.restore();}}
 function draw(){renderPhoto(canvas,true);}
 const fields=[...controls.querySelectorAll('input')].filter(e=>e.type!=='file'&&e!==compare);
 const snapshot=()=>fields.map(e=>e.type==='checkbox'?e.checked:e.value);
 let history=[snapshot()],cursor=0;
 const restore=()=>{fields.forEach((e,i)=>{if(e.type==='checkbox')e.checked=history[cursor][i];else e.value=history[cursor][i];});draw();};
 const bar=document.createElement('div');controls.prepend(bar);
 const action=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;bar.append(b);};
 action(tr('Undo','تراجع'),()=>{if(cursor>0){cursor--;restore();}});
 action(tr('Redo','إعادة'),()=>{if(cursor<history.length-1){cursor++;restore();}});
 function record(){history=history.slice(0,cursor+1);history.push(snapshot());if(history.length>60)history.shift();cursor=history.length-1;draw();}
 action(tr('Blue template','قالب أزرق'),()=>{gradient.checked=true;bg.value='#142b68';bg2.value='#56c8ee';pad.value=15;ink.value='#ffffff';record();});
 action(tr('Warm template','قالب دافئ'),()=>{gradient.checked=true;bg.value='#7c284c';bg2.value='#ffbd75';pad.value=15;ink.value='#ffffff';record();});
 action(tr('Minimal template','قالب بسيط'),()=>{gradient.checked=false;bg.value='#ffffff';pad.value=12;ink.value='#222222';record();});
 action(tr('Ocean','المحيط'),()=>{gradient.checked=true;bg.value='#063970';bg2.value='#32d6c5';pad.value=18;frame.checked=true;ink.value='#ffffff';record();});
 action(tr('Night','ليلي'),()=>{gradient.checked=true;bg.value='#10101e';bg2.value='#6238a8';pad.value=18;ink.value='#ffffff';record();});
 action(tr('Clear background image','إزالة صورة الخلفية'),()=>{backdrop=null;backdropBlob=null;draw();});
 action(tr('Apply style to batch','توحيد التصميم'),()=>{const values=snapshot();for(const entry of items){entry.studioStyle=values.slice();entry.studioBackdrop=backdropBlob;}toast(tr('Style copied; open each image to review','تم نسخ التصميم؛ افتح كل صورة للمراجعة'));});
 if(a.studioStyle&&a.studioStyle.length===fields.length){history=[a.studioStyle.slice()];restore();}
 controls.addEventListener('input',e=>{if(e.target!==bgFile)draw();});controls.addEventListener('change',e=>{if(fields.includes(e.target))record();});draw();
 $('peCancel').onclick=closePhotoEditor;
 $('peSave').onclick=async()=>{const b=$('peSave');b.disabled=true;try{const c=document.createElement('canvas');renderPhoto(c,false);const blob=await new Promise(resolve=>c.toBlob(resolve,jpeg.checked&&a.type!=='icon'?'image/jpeg':'image/png',Number(quality.value)/100));if(!blob)throw Error();if(photoPanel!==p||item()!==a)return;const u=URL.createObjectURL(blob);if(!a.originalUrl)a.originalUrl=a.url;else if(a.url!==a.originalUrl)URL.revokeObjectURL(a.url);a.studioStyle=snapshot();a.studioBackdrop=backdropBlob;a.jpegQuality=Number(quality.value)/100;a.url=u;a.w=c.width;a.h=c.height;a.bytes=blob.size;const t=document.createElement('canvas'),r=100/Math.max(c.width,c.height);t.width=Math.max(1,c.width*r);t.height=Math.max(1,c.height*r);t.getContext('2d').drawImage(c,0,0,t.width,t.height);a.thumb=t.toDataURL();Object.assign(a,{zoom:1,x:.5,y:.5});closePhotoEditor();await select(index);}catch(e){b.disabled=false;toast(tr('Unable to save edit','تعذر حفظ التعديل'));}};
}

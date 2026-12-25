'use strict';
let photoPanel=null,photoOpening=false;
function closePhotoEditor(){if(!photoPanel)return false;if(photoPanel.studioCleanup)photoPanel.studioCleanup();photoPanel.remove();photoPanel=null;document.body.style.overflow='';$('editor').inert=false;return true;}
async function openPhotoEditor(){
 if(photoPanel||photoOpening||busy||!item())return;
 const a=item();let img;photoOpening=true;try{img=await decode(a.originalUrl||a.url);}catch(e){toast(language==='ar'?'تعذر فتح الصورة':'Unable to open image');return;}finally{photoOpening=false;}if(photoPanel||item()!==a||$('editor').hidden){img.removeAttribute('src');return;}
 const ar=language==='ar', tr=(en,arab)=>ar?arab:en;
 const p=document.createElement('section');photoPanel=p;p.dataset.noTranslate='';
 p.className='studio-shell';
 p.innerHTML='<div style="display:flex;justify-content:space-between;gap:8px"><button id="peCancel">'+tr('Cancel','إلغاء')+'</button><strong>'+tr('Design studio','استوديو التصميم')+'</strong><button id="peSave">'+tr('Save','حفظ')+'</button></div><div style="flex:1;min-height:180px;display:grid;place-items:center;background:#777"><canvas id="peCanvas" style="max-width:100%;max-height:45vh;object-fit:contain"></canvas></div>';
 const controls=document.createElement('div');controls.className='studio-controls';p.append(controls);
 const field=(id,label,type,value,extra='')=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';l.textContent=label;const el=document.createElement('input');el.id=id;el.type=type;el.value=value;if(extra){for(const [k,v] of Object.entries(extra))el[k]=v;}l.append(el);controls.append(l);return el;};
 const target=dimensions(a);
 const w=field('peW',tr('Width','العرض'),'number',target[0],{min:target[0],max:target[0],readOnly:true});
 const h=field('peH',tr('Height','الارتفاع'),'number',target[1],{min:target[1],max:target[1],readOnly:true});
 const range=(id,en,arab,v,min,max)=>field(id,tr(en,arab),'range',v,{min,max,step:1});
 const zoom=range('peZoom','Crop zoom','تكبير القص',100,100,300), x=range('peX','Move left / right','تحريك يسار / يمين',50,0,100),y=range('peY','Move up / down','تحريك أعلى / أسفل',50,0,100);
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
 if(backdropBlob){const u=URL.createObjectURL(backdropBlob);try{backdrop=await decode(u);}catch(e){backdropBlob=null;}finally{URL.revokeObjectURL(u);}}if(photoPanel!==p){img.removeAttribute('src');if(backdrop)backdrop.removeAttribute('src');return;}
 bgFile.onchange=async()=>{const f=bgFile.files[0];if(!f)return;const u=URL.createObjectURL(f);try{const next=await decode(u);if(photoPanel!==p){next.removeAttribute('src');return;}if(backdrop)backdrop.removeAttribute('src');backdrop=next;backdropBlob=f;record();}catch(e){toast(tr('Cannot open background','تعذر فتح الخلفية'));}finally{URL.revokeObjectURL(u);}};
 document.body.append(p);document.body.style.overflow='hidden';$('editor').inert=true;
 const canvas=$('peCanvas');
 let cutCache=null,cutTolerance=-1,portrait=null,portraitEnabled=false;
 function source(){if(portraitEnabled&&portrait)return portrait;if(!removeBg.checked)return img;const limit=Number(tolerance.value);if(cutCache&&cutTolerance===limit)return cutCache;if(cutCache){cutCache.width=cutCache.height=1;cutCache=null;}const c=document.createElement('canvas'),r=Math.min(1,2048/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*r));c.height=Math.max(1,Math.round(img.height*r));const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);const d=ctx.getImageData(0,0,c.width,c.height),p=d.data,W=c.width,H=c.height,N=W*H,seen=new Uint8Array(N),q=new Int32Array(N);let head=0,tail=0;const ref=[p[0],p[1],p[2]];function add(i){if(seen[i])return;seen[i]=1;const j=i*4;if(Math.hypot(p[j]-ref[0],p[j+1]-ref[1],p[j+2]-ref[2])<=limit){q[tail++]=i;p[j+3]=0;}}for(let x=0;x<W;x++){add(x);add((H-1)*W+x);}for(let y=0;y<H;y++){add(y*W);add(y*W+W-1);}while(head<tail){const i=q[head++],x=i%W;if(x)add(i-1);if(x<W-1)add(i+1);if(i>=W)add(i-W);if(i<N-W)add(i+W);}ctx.putImageData(d,0,0);cutCache=c;cutTolerance=limit;return c;}
 function renderPhoto(c,preview){const [W,H]=target;const r=preview?Math.min(1,850/Math.max(W,H)):1;c.width=Math.max(1,Math.round(W*r));c.height=Math.max(1,Math.round(H*r));const ctx=c.getContext('2d'),cw=c.width,ch=c.height;ctx.fillStyle=bg.value;if(gradient.checked){const g=ctx.createLinearGradient(0,0,cw,ch);g.addColorStop(0,bg.value);g.addColorStop(1,bg2.value);ctx.fillStyle=g;}if(backgroundVisible.checked&&!(transparent.checked&&a.type==='icon'))ctx.fillRect(0,0,cw,ch);if(backdrop&&backgroundVisible.checked&&a.type!=='wear'){const z=Math.max(cw/backdrop.width,ch/backdrop.height);ctx.drawImage(backdrop,(cw-backdrop.width*z)/2,(ch-backdrop.height*z)/2,backdrop.width*z,backdrop.height*z);}
 const m=a.type==='wear'?0:Number(pad.value)/100,iw=cw*(1-2*m),ih=ch*(1-2*m),left=cw*m,top=ch*m,z=Math.min(iw/img.width,ih/img.height)*Number(zoom.value)/100,dw=img.width*z,dh=img.height*z;if(frame.checked&&a.type!=='wear'&&a.type!=='icon'){const f=Math.max(2,Math.min(cw,ch)*.015);ctx.fillStyle=frameColor.value;const fx=left+(iw-dw)/2+iw*(Number(x.value)-50)/100,fy=top+(ih-dh)/2+ih*(Number(y.value)-50)/100,rad=Math.min(dw,dh)*(Number(frameKind.value)===1?.075:.025);ctx.beginPath();if(ctx.roundRect)ctx.roundRect(fx-f,fy-f,dw+2*f,dh+2*f,rad);else ctx.rect(fx-f,fy-f,dw+2*f,dh+2*f);ctx.fill();if(Number(frameKind.value)===3)ctx.fillRect(fx-dw*.04,fy+dh,dw*1.08,f*2);}ctx.save();ctx.beginPath();ctx.rect(left,top,iw,ih);ctx.clip();ctx.filter='brightness('+brightness.value+'%) contrast('+contrast.value+'%) saturate('+sat.value+'%)';if(imageVisible.checked)ctx.drawImage(source(),left+(iw-dw)/2+iw*(Number(x.value)-50)/100,top+(ih-dh)/2+ih*(Number(y.value)-50)/100,dw,dh);ctx.restore();if(textVisible.checked&&a.type!=='wear'){for(const layer of liveLayers()){if(!layer.text)continue;ctx.save();ctx.fillStyle=layer.ink;ctx.font=(layer.weight?'bold ':'normal ')+Math.max(8,cw*layer.size/100)+'px '+layer.font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.translate(cw*layer.x/100,ch*layer.y/100);ctx.rotate(layer.rotation*Math.PI/180);ctx.globalAlpha=layer.opacity/100;if(layer.shadow){ctx.shadowColor='#0008';ctx.shadowBlur=cw*.012;}if(layer.outline){ctx.strokeStyle=layer.ink==='#000000'?'#ffffff':'#000000';ctx.lineWidth=Math.max(1,cw*.003);ctx.strokeText(layer.text,0,0,cw*.94);}ctx.fillText(layer.text,0,0,cw*.94);ctx.restore();}}if(preview&&Number(compare.value)<100){const z=Math.min(cw/img.width,ch/img.height);ctx.save();ctx.beginPath();ctx.rect(cw*Number(compare.value)/100,0,cw,ch);ctx.clip();ctx.fillStyle='#888';ctx.fillRect(0,0,cw,ch);ctx.drawImage(img,(cw-img.width*z)/2,(ch-img.height*z)/2,img.width*z,img.height*z);ctx.restore();}}
 let guides=false,snapGuides=false;
 let pending=0;function draw(){if(pending)return;pending=requestAnimationFrame(()=>{pending=0;if(photoPanel!==p)return;renderPhoto(canvas,true);if(guides){const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;g.save();g.strokeStyle='#58e8ff';g.lineWidth=1;g.setLineDash([6,5]);for(const n of [1/3,.5,2/3]){g.beginPath();g.moveTo(W*n,0);g.lineTo(W*n,H);g.moveTo(0,H*n);g.lineTo(W,H*n);g.stroke();}g.restore();}fitPreview();syncValues();});}
 const fields=[...controls.querySelectorAll('input')].filter(e=>e.type!=='file'&&e!==compare);
 const readLayer=()=>({text:text.value,ink:ink.value,size:+size.value,x:+tx.value,y:+ty.value,rotation:+rotation.value,opacity:+opacity.value,shadow:shadow.checked,font:font.value,outline:outline.checked,weight:weight.checked});
 let layers=Array.isArray(a.studioTexts)?a.studioTexts.map(v=>({...v})):[readLayer()],selectedLayer=0;
 const liveLayers=()=>layers.map((v,i)=>i===selectedLayer?readLayer():v);
 const snapshot=()=>({values:fields.map(e=>e.type==='checkbox'?e.checked:e.value),layers:liveLayers(),selected:selectedLayer});
 function loadLayer(){const v=layers[selectedLayer];if(!v)return;text.value=v.text;ink.value=v.ink;size.value=v.size;tx.value=v.x;ty.value=v.y;rotation.value=v.rotation;opacity.value=v.opacity;shadow.checked=v.shadow;font.value=v.font;outline.checked=v.outline;weight.checked=v.weight;}
 function restoreState(state){const values=Array.isArray(state)?state:state.values;fields.forEach((e,i)=>{if(values[i]===undefined)return;if(e.type==='checkbox')e.checked=values[i];else e.value=values[i];});if(!Array.isArray(state)){layers=state.layers.map(v=>({...v}));selectedLayer=Math.min(state.selected,layers.length-1);}else{layers=[readLayer()];for(const e of [caption2,text3])if(e.value)layers.push({...readLayer(),text:e.value,y:Math.min(95,+ty.value+layers.length*8)});selectedLayer=0;}loadLayer();}
 let history=[snapshot()],cursor=0;
 const restore=()=>{restoreState(history[cursor]);draw();};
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
 action(tr('Clear background image','إزالة صورة الخلفية'),()=>{if(backdrop)backdrop.removeAttribute('src');backdrop=null;backdropBlob=null;draw();});
 action(tr('Apply style to batch','توحيد التصميم'),()=>{const values=snapshot();for(const entry of items){entry.studioStyle=JSON.parse(JSON.stringify(values));entry.studioTexts=values.layers.map(v=>({...v}));entry.studioBackdrop=backdropBlob;}toast(tr('Style copied; open each image to review','تم نسخ التصميم؛ افتح كل صورة للمراجعة'));});
 if(a.studioStyle&&(Array.isArray(a.studioStyle)||a.studioStyle.values)){restoreState(a.studioStyle);history=[snapshot()];}
 const header=p.firstElementChild,stage=header.nextElementSibling;
 header.className='studio-header';stage.className='studio-stage';canvas.removeAttribute('style');
 const status=document.createElement('div');status.className='studio-status';stage.after(status);
 const tabs=document.createElement('nav');tabs.className='studio-tabs';p.append(tabs);
 const groups=[
 ['crop','Crop','قص',[w,h,zoom,x,y,pad]],
 ['sliders','Adjust','ضبط',[brightness,contrast,sat,removeBg,tolerance,compare]],
 ['type','Text','نصوص',[text,ink,size,tx,ty,rotation,opacity,shadow,font,outline,weight]],
 ['image','Background','خلفية',[bg,bg2,gradient,bgFile,transparent]],
 ['phone','Frames','إطارات',[frame,frameKind,frameColor]],
 ['grid','Templates','قوالب',[]],
 ['layers','Layers','طبقات',[imageVisible,textVisible,backgroundVisible,textOrder]],
 ['save','Export','تصدير',[quality,jpeg]]];
 const glyphs={crop:'M6 2V16H22M2 6H16V22',sliders:'M4 6H20M4 12H20M4 18H20M8 3V9M16 9V15M10 15V21',type:'M4 5H20M12 5V20M8 20H16',image:'M3 3H21V21H3ZM3 17L9 11L14 16L18 12L21 15',phone:'M7 2H17V22H7ZM10 19H14',grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',layers:'M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16',save:'M12 2V15M7 10L12 15L17 10M4 16V22H20V16'};
 const panels=[];let active=0;
 const defaults=new Map(fields.map(e=>[e,e.type==='checkbox'?e.checked:e.defaultValue]));
 const outputs=new Map();
 for(const [i,g] of groups.entries()){
   const panel=document.createElement('div');panel.className='studio-toolpanel';controls.append(panel);panels.push(panel);
   for(const e of g[3]){const l=e.parentElement;l.className='studio-field';panel.append(l);if(e.type==='range'){const out=document.createElement('output');out.className='studio-value';l.append(out);outputs.set(e,out);const reset=document.createElement('button');reset.type='button';reset.className='studio-reset';reset.textContent='↺';reset.setAttribute('aria-label',tr('Reset','إعادة ضبط'));reset.onclick=()=>{e.value=defaults.get(e);record();};l.append(reset);}}
   const b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[g[0]]+'"/></svg><span>'+tr(g[1],g[2])+'</span>';b.onclick=()=>{document.activeElement.blur();activate(i);};tabs.append(b);
 }
 const layerPicker=document.createElement('select');layerPicker.setAttribute('aria-label',tr('Select text','اختيار النص'));const layerBar=document.createElement('div');layerBar.className='studio-field';layerBar.append(layerPicker);panels[2].prepend(layerBar);
 function layerButton(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;layerBar.append(b);}
 function updatePicker(){const names=liveLayers().map((v,i)=>v.text||tr('Text ','نص ')+(i+1));if(layerPicker.options.length!==names.length||names.some((v,i)=>layerPicker.options[i]?.textContent!==v)){layerPicker.replaceChildren(...names.map((v,i)=>new Option(v,String(i))));}layerPicker.value=String(selectedLayer);}
 layerPicker.onchange=()=>{layers=liveLayers();selectedLayer=Number(layerPicker.value);loadLayer();draw();};
 layerButton(tr('+ Add text','+ إضافة نص'),()=>{layers=liveLayers();layers.push({...readLayer(),text:'',x:50,y:50});selectedLayer=layers.length-1;loadLayer();record();text.focus();});
 layerButton(tr('Delete','حذف'),()=>{layers=liveLayers();layers.splice(selectedLayer,1);if(!layers.length)layers.push({...readLayer(),text:''});selectedLayer=Math.min(selectedLayer,layers.length-1);loadLayer();record();});
 const fontList=document.createElement('datalist');fontList.id='studioFontList';for(const f of ['sans-serif','serif','monospace','cursive','sans-serif-condensed','sans-serif-light','sans-serif-medium','Roboto','Noto Sans','Noto Serif','Noto Sans Arabic','Noto Naskh Arabic','Noto Kufi Arabic','Droid Sans Arabic','Arial','Tahoma','Verdana','Georgia','Times New Roman','Courier New','Amiri','Cairo','Tajawal','Almarai','IBM Plex Sans Arabic','Scheherazade New'])fontList.append(new Option(f,f));p.append(fontList);font.setAttribute('list',fontList.id);
 const arrows=document.createElement('div');arrows.className='studio-field';arrows.dir='ltr';for(const [label,dx,dy] of [['←',-5,0],['↑',0,-5],['↓',0,5],['→',5,0],['◎',0,0]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{x.value=label==='◎'?50:Math.max(0,Math.min(100,+x.value+dx));y.value=label==='◎'?50:Math.max(0,Math.min(100,+y.value+dy));record();};arrows.append(b);}panels[0].prepend(arrows);const guidesBar=document.createElement('div');guidesBar.className='studio-field';for(const [name,fn] of [[tr('Grid guides','شبكة المحاذاة'),()=>{guides=!guides;draw();}],[tr('Snap to guides','التقاط المحاذاة'),()=>{snapGuides=!snapGuides;toast(snapGuides?tr('Snap enabled','المحاذاة مفعلة'):tr('Snap disabled','المحاذاة معطلة'));}],[tr('Center text','توسيط النص'),()=>{tx.value=50;ty.value=50;record();}]]){const b=document.createElement('button');b.textContent=name;b.onclick=fn;guidesBar.append(b);}panels[0].prepend(guidesBar);if(window.PortraitCutout){const ai=document.createElement('button');ai.textContent=tr('AI portrait background removal','إزالة خلفية الأشخاص بالذكاء الاصطناعي');ai.onclick=async()=>{if(portrait){portraitEnabled=!portraitEnabled;ai.setAttribute('aria-pressed',String(portraitEnabled));draw();return;}ai.disabled=true;try{toast(tr('Processing portrait locally…','جارٍ فصل الشخص محلياً…'));await new Promise(r=>setTimeout(r,40));const c=document.createElement('canvas'),ratio=Math.min(1,1600/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));c.getContext('2d').drawImage(img,0,0,c.width,c.height);const encoded=await asBase64(await encode(c,'image/jpeg',.94));const result=PortraitCutout.remove(encoded);if(!result)throw Error();portrait=await decode('data:image/png;base64,'+result);if(photoPanel!==p){portrait.removeAttribute('src');portrait=null;return;}portraitEnabled=true;ai.setAttribute('aria-pressed','true');if(a.type==='icon')transparent.checked=true;else backgroundVisible.checked=false;draw();}catch(e){toast(tr('Portrait segmentation failed','تعذر فصل الشخص عن الخلفية'));}finally{ai.disabled=false;}};panels[1].prepend(ai);}
 const actions=[...bar.children];header.insertBefore(actions[0],header.lastElementChild);header.insertBefore(actions[1],header.lastElementChild);actions[0].textContent='↶';actions[1].textContent='↷';actions[0].setAttribute('aria-label',tr('Undo','تراجع'));actions[1].setAttribute('aria-label',tr('Redo','إعادة'));
 const colors=['linear-gradient(135deg,#142b68,#56c8ee)','linear-gradient(135deg,#7c284c,#ffbd75)','#ffffff','linear-gradient(135deg,#063970,#32d6c5)','linear-gradient(135deg,#10101e,#6238a8)'];
 for(let i=2;i<7;i++){const b=actions[i];b.className='studio-template';const sw=document.createElement('span');sw.style.background=colors[i-2];b.prepend(sw);panels[5].append(b);}
 panels[3].append(actions[7]);panels[7].append(actions[8]);bar.remove();
 function activate(i){active=i;panels.forEach((v,j)=>v.hidden=i!==j);[...tabs.children].forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)));controls.scrollTop=0;draw();}
 function syncValues(){w.value=target[0];h.value=target[1];updatePicker();for(const [e,out] of outputs)out.textContent=e.value;status.textContent=w.value+' × '+h.value+' px';actions[0].disabled=cursor===0;actions[1].disabled=cursor===history.length-1;}
 function fitPreview(){const r=Math.min((stage.clientWidth-16)/canvas.width,(stage.clientHeight-16)/canvas.height);if(r>0){canvas.style.width=Math.floor(canvas.width*r)+'px';canvas.style.height=Math.floor(canvas.height*r)+'px';}}
 const ro=new ResizeObserver(fitPreview);ro.observe(stage);p.studioCleanup=()=>{ro.disconnect();if(pending)cancelAnimationFrame(pending);pointers.clear();canvas.width=canvas.height=1;if(cutCache){cutCache.width=cutCache.height=1;cutCache=null;}if(portrait){portrait.removeAttribute('src');portrait=null;}if(backdrop){backdrop.removeAttribute('src');backdrop=null;}img.removeAttribute('src');};
 const pointers=new Map();let gesture=null;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));const snap=v=>snapGuides?([33,50,67].find(n=>Math.abs(v-n)<3)??v):v;
 canvas.onpointerdown=e=>{document.activeElement.blur();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,ox:Number(active===2?tx.value:x.value),oy:Number(active===2?ty.value:y.value),zoom:Number(zoom.value),size:Number(size.value)};if(pointers.size===2){const [a,b]=pointers.values();gesture.dist=Math.hypot(a.x-b.x,a.y-b.y);gesture.zoom=Number(zoom.value);gesture.size=Number(size.value);}};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2&&gesture.dist){const [a,b]=pointers.values(),r=Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,gesture.dist);if(active===2)size.value=clamp(gesture.size*r,2,20);else zoom.value=clamp(gesture.zoom*r,100,300);}else if(pointers.size===1&&!gesture.dist){const dx=(e.clientX-gesture.x)*100/canvas.clientWidth,dy=(e.clientY-gesture.y)*100/canvas.clientHeight;if(active===2){tx.value=snap(clamp(gesture.ox+dx,0,100));ty.value=snap(clamp(gesture.oy+dy,5,95));}else{x.value=snap(clamp(gesture.ox+dx,0,100));y.value=snap(clamp(gesture.oy+dy,0,100));}}draw();};
 canvas.onpointerup=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);if(!pointers.size){gesture=null;record();}};
 for(const e of [text,caption2,text3,font])e.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();e.blur();}});
 activate(0);
 controls.addEventListener('input',e=>{if(e.target!==bgFile)draw();});controls.addEventListener('change',e=>{if(fields.includes(e.target))record();});draw();
 $('peCancel').onclick=closePhotoEditor;
 $('peSave').onclick=async()=>{const b=$('peSave');b.disabled=true;try{const c=document.createElement('canvas');renderPhoto(c,false);const blob=await new Promise(resolve=>c.toBlob(resolve,jpeg.checked&&a.type!=='icon'?'image/jpeg':'image/png',Number(quality.value)/100));if(!blob)throw Error();if(photoPanel!==p||item()!==a)return;const u=URL.createObjectURL(blob);if(!a.originalUrl)a.originalUrl=a.url;else if(a.url!==a.originalUrl)URL.revokeObjectURL(a.url);a.studioStyle=snapshot();a.studioTexts=liveLayers();a.studioBackdrop=backdropBlob;a.jpegQuality=Number(quality.value)/100;a.url=u;a.w=c.width;a.h=c.height;a.bytes=blob.size;const t=document.createElement('canvas'),r=100/Math.max(c.width,c.height);t.width=Math.max(1,c.width*r);t.height=Math.max(1,c.height*r);t.getContext('2d').drawImage(c,0,0,t.width,t.height);a.thumb=t.toDataURL();t.width=t.height=1;c.width=c.height=1;Object.assign(a,{mode:'fit',zoom:1,x:.5,y:.5});closePhotoEditor();await select(index);}catch(e){b.disabled=false;toast(tr('Unable to save edit','تعذر حفظ التعديل'));}};
}

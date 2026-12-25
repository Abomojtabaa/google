'use strict';
const $=id=>document.getElementById(id);
const shapes={
  book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  share:'M8 11L16 6M8 13L16 18M5 9A3 3 0 1 0 5.01 9M19 2A3 3 0 1 0 19.01 2M19 16A3 3 0 1 0 19.01 16',
  plus:'M12 5V19M5 12H19', lock:'M6 10H18Q20 10 20 12V19Q20 21 18 21H6Q4 21 4 19V12Q4 10 6 10M7 10V7A5 5 0 0 1 17 7V10M12 14V17',
  phone:'M8 2H16Q18 2 18 4V20Q18 22 16 22H8Q6 22 6 20V4Q6 2 8 2M11 19H13',
  tablet:'M6 2H18Q20 2 20 4V20Q20 22 18 22H6Q4 22 4 20V4Q4 2 6 2M11 19H13',
  wide:'M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4M19 11V13',
  fold:'M12 5L4 3Q2 2 2 5V17Q2 19 4 19L12 21L20 19Q22 19 22 17V5Q22 2 20 3L12 5V21',
  watch:'M12 5A7 7 0 1 1 11.99 5M8 6L9 2H15L16 6M8 18L9 22H15L16 18M12 9V12L14 13',
  tv:'M4 4H20Q22 4 22 6V15Q22 17 20 17H4Q2 17 2 15V6Q2 4 4 4M8 21H16M12 17V21',
  image:'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3M3 17L9 11L13 15L16 12L21 17M15 7A1 1 0 1 0 15.01 7',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  car:'M3 18V12L6 6H18L21 12V18H3ZM3 12H21M6 18V20M18 18V20M7 15H8M16 15H17',
  xr:'M5 6H19Q22 6 22 10V15Q22 18 19 18H16L12 15L8 18H5Q2 18 2 15V10Q2 6 5 6M6 11H8M16 11H18',
  left:'M15 6L9 12L15 18',back:'M5 12H19M13 6L19 12L13 18',down:'M6 9L12 15L18 9',
  undo:'M3 10A9 9 0 1 1 5 18M3 4V10H9',
  trash:'M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
  fit:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M8 8H16V16H8Z',
  crop:'M6 2V16Q6 18 8 18H22M2 6H16Q18 6 18 8V22',
  save:'M12 3V15M7 10L12 15L17 10M4 15V19Q4 21 6 21H18Q20 21 20 19V15',
  x:'M6 6L18 18M6 18L18 6',check:'M4 12L10 18L20 6'
};
function icon(key) {
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[key]+'"/></svg>';
}
function badge(type) {
  const [,glyph,ink,bg]=presets[type];
  return '<span class="badge" style="color:'+ink+';background:'+bg+'">'+icon(glyph)+'</span>';
}
function sizeText(d) {return d[0]+' × '+d[1];}
function pressed(el,on) {el.setAttribute('aria-pressed',String(on));}
function button(html,fn,parent) {
  const el=document.createElement('button');
  el.innerHTML=html; el.onclick=fn; parent.appendChild(el); return el;
}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
for(const type of Object.keys(presets).slice(2)) {
  const [name,,,,sizes]=presets[type];
  const subtitle=type==='fold'?'الشاشة الداخلية والخارجية':sizeText(sizes[0])+(sizes.length>1?'  ·  خيارات أخرى':'');
  button(badge(type)+'<span><strong>'+name+'</strong><small>'+subtitle.replace(/^[0-9]+ × [0-9]+/,'<bdi>$&</bdi>')+'</small></span><i>'+icon('left')+'</i>',()=>pick(type),$('templates'));
}
let items=[], index=0, inputType=null, current=null, busy=false, timer, generation=0;
const item=()=>items[index];
function toast(msg) {
  clearTimeout(timer); $('toast').textContent=msg; $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,3800);
}
function loading(text) {
  busy=!!text; $('loading').hidden=!busy; $('progress').textContent=text||'';
}
let sheetEpoch=0;const sheetCleanups=new Set();
function onSheetCleanup(fn){sheetCleanups.add(fn);return ()=>sheetCleanups.delete(fn);}
function cleanSheet(){sheetEpoch++;for(const fn of sheetCleanups){try{fn();}catch(e){}}sheetCleanups.clear();const content=$('content');for(const v of content.querySelectorAll('video,audio')){try{v.pause();v.removeAttribute('src');v.load();}catch(e){}}for(const c of content.querySelectorAll('canvas')){c.width=c.height=1;}for(const img of content.querySelectorAll('img')){if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);img.removeAttribute('src');}content.replaceChildren();}
function sheet(title,html) {
  cleanSheet();$('shade').classList.remove('tool-screen');
  $('title').textContent=title; $('content').innerHTML=html; $('content').scrollTop=0;
  $('shade').hidden=false; document.body.style.overflow='hidden';
  $('home').inert=$('editor').inert=$('toolsHub').inert=true;
  $('close').focus({preventScroll:true});
}
function dismiss() {
  cleanSheet();$('shade').classList.remove('tool-screen');$('shade').hidden=true;document.body.style.overflow='';
  $('home').inert=$('editor').inert=$('toolsHub').inert=false;
}
function clearAll() {
  generation++;
  items.forEach(i=>{URL.revokeObjectURL(i.url);if(i.originalUrl)URL.revokeObjectURL(i.originalUrl);}); items=[];if(current)current.removeAttribute('src');current=null;index=0;
  $('thumbs').innerHTML='';$('preview').width=$('preview').height=1;
  dismiss(); $('toolsHub').hidden=true;$('editor').hidden=true;$('home').hidden=false;window.scrollTo(0,0);
}
function goBack() {
  if(busy) return true;
  if(closePhotoEditor()) return true;
  if(!$('shade').hidden){dismiss();return true;}
  if(!$('toolsHub').hidden){closeToolsHub();return true;}
  if(!items.length) return false;
  sheet('العودة إلى القوالب','<p>ستفقد التعديلات غير المحفوظة. تظل الصور الأصلية والنسخ المحفوظة في المعرض كما هي.</p>');
  button('العودة إلى القوالب',clearAll,$('content')).className='primary';
  button('متابعة التعديل',dismiss,$('content')).className='secondary';
  return true;
}
$('close').onclick=()=>{if(!busy)dismiss();};
$('shade').onclick=e=>{if(e.target===$('shade')&&!busy)dismiss();};
$('back').onclick=goBack;
window.onkeydown=e=>{if(e.key==='Escape')goBack();};
$('guide').onclick=()=>{
  sheet('دليل صور Google Play','<h3>كيف تبدأ؟</h3><p>اختر قالبًا ثم صورة أو حتى 8 صور. زر «اختر الصور» يقترح قالبًا حسب أبعاد كل صورة. اضغط اسم القالب في المحرّر لتغييره. لكل صورة إعداداتها الخاصة. اضغط معلومات الأصل لفحص الأبعاد، أو اختر مقاس هاتف مخصّصًا. بعد الحفظ يمكنك مشاركة النسخ الجديدة من قائمة أندرويد.</p>'+
  '<h3>المقاسات والصيغ</h3><p>الأيقونة والصورة الترويجية وبانر التلفزيون لها أبعاد محددة. مقاسات اللقطات هنا خيارات مناسبة ضمن نطاقات المتجر. يُقبل للهاتف ضلع بين 320 و3840 بكسل، على ألّا يتجاوز الأطول 2.3 ضعف الأقصر.</p>'+
  '<p>يحفظ الوضع التلقائي صورًا دون شفافية بصيغة PNG ‏24 بت، أو JPEG عند تجاوز 8 ميغابايت أو غياب دعم PNG. راجع النتيجة قبل الرفع. قد يخفي القص جزءًا من الواجهة.</p>'+
  Object.values(presets).map(p=>'<details><summary>'+p[0]+'</summary>'+p[5]+'</details>').join('')+
  '<h3>خصوصيتك</h3><p>تُحفَظ النسخ الجديدة في مجلد <bdi>Pictures/GPC StoreFit</bdi> دون تغيير الأصل أو رفع الصور إلى الإنترنت.</p>'+
  '<p><bdi>GPC StoreFit:Image Resizer</bdi> أداة مستقلة لا تتبع Google. راجع متطلبات المحتوى والنشر في مركز مساعدة Google Play Console، المقالة 9866151. مطابقة الأبعاد وحدها لا تضمن القبول.</p>');
};
function pick(type) {
  if(items.length>=8) return toast('يمكن تجهيز 8 صور في الدفعة الواحدة.');
  const open=()=>{inputType=type;$('files').value='';$('files').click();};
  if(localStorage.getItem('photoConsent')==='yes') return open();
  const ar=language==='ar';
  sheet(ar?'السماح بالوصول إلى الصور والملفات':'Allow access to photos and files',
    '<div data-no-translate><p>'+(ar?'يحتاج التطبيق إلى إذنك لاختيار الصور من الاستوديو وتجهيزها وحفظ نسخ جديدة. سيعرض أندرويد منتقي الصور لتحديد الصور التي تسمح بالوصول إليها فقط. لا يتم الوصول إلى جميع ملفات جهازك أو رفعها إلى الإنترنت.':'The app needs your permission to select images from your gallery, resize them and save new copies. Android will open its photo picker so you can grant access only to the images you choose. The app does not access all device files or upload them.')+'</p></div>');
  button(ar?'السماح واختيار الصور':'Allow and choose images',()=>{
    localStorage.setItem('photoConsent','yes');dismiss();open();
  },$('content')).className='primary';
  button(ar?'إلغاء':'Cancel',dismiss,$('content')).className='secondary';
}
$('start').onclick=()=>pick(null);
$('add').onclick=()=>pick(item().type);
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pick(b.dataset.pick));
function decode(url) {
  return new Promise((resolve,reject)=>{
    const img=new Image();const finish=(error)=>{img.onload=img.onerror=null;clearTimeout(timeout);if(error){img.removeAttribute('src');reject(error);}else resolve(img);};const timeout=setTimeout(()=>finish(new Error('Image decode timed out')),30000);
    img.onload=()=>finish();img.onerror=()=>finish(new Error('تعذّر قراءة الصورة'));img.src=url;
  });
}
$('files').onchange=async e=>{
  const files=Array.from(e.target.files);
  if(!files.length)return;
  const start=items.length;
  let failed=0;
  const selected=files.slice(0,8-start);
  for (const file of selected) {
    loading('تجهيز المعاينة…');
    let url=URL.createObjectURL(file);
    try {
      if(/svg/i.test(file.type)) throw Error();
      const img=await decode(url);
      let w=img.naturalWidth,h=img.naturalHeight;
      if(!w || !h) throw Error();
      const entry={url,w,h,bytes:file.size};
      choose(entry,inputType||(w/h>.88 && w/h<1.14?'icon':Math.abs(w/h-2.048)<.02?'feature':'phone'));
      const thumb=document.createElement('canvas');
      const factor=100/Math.max(w,h);
      thumb.width=Math.max(1,w*factor);thumb.height=Math.max(1,h*factor);
      thumb.getContext('2d').drawImage(img,0,0,thumb.width,thumb.height);
      entry.thumb=thumb.toDataURL('image/png');thumb.width=thumb.height=1;img.removeAttribute('src');
      items.push(entry);
    } catch(err) {failed++;URL.revokeObjectURL(url);}
  }
  $('files').value='';loading();
  if(items.length>start) {
    $('home').hidden=true;$('editor').hidden=false;
    window.scrollTo(0,0); await select(start);
  }
  if(failed) toast('تعذّر فك ترميز بعض الصور أو لا تكفي ذاكرة الجهاز. جرّب صيغة PNG أو JPEG.');
  else if(files.length>selected.length) toast('اقتصر الاختيار على 8 صور في هذه الدفعة.');
};
async function select(n) {
  const token=++generation;
  index=n;if(current){current.removeAttribute('src');current=null;}
  $('thumbs').innerHTML='';
  items.forEach((entry,j)=>{
    const b=button('<img alt="الصورة '+(j+1)+'" src="'+entry.thumb+'">',()=>{select(j).then(()=>openPhotoEditor());},$('thumbs'));
    pressed(b,j===n);
  });
  const active=$('thumbs').children[n];
  const strip=$('thumbs').getBoundingClientRect(), pos=active.getBoundingClientRect();
  $('thumbs').scrollLeft+=pos.x+pos.width/2-strip.x-strip.width/2;
  $('saveText').textContent=items.length===1?'حفظ في المعرض':'حفظ الكل في المعرض ('+items.length+')';
  $('batch').hidden=items.length<2;
  $('add').disabled=items.length===8;
  $('preview').width=1;
  $('photoEdit').hidden=false;
  refresh();
  try {
    const img=await decode(item().url);
    if(token===generation){current=img;draw();}else img.removeAttribute('src');
  } catch(e) {if(token===generation)toast('تعذّر فتح الصورة. أعد اختيارها.');}
}
$('remove').onclick=()=>{
  if(items.length===1)return goBack();
  URL.revokeObjectURL(item().url);if(item().originalUrl)URL.revokeObjectURL(item().originalUrl);items.splice(index,1); select(Math.min(index,items.length-1));
};
function fileSize(n) {
  return n<1048576 ? Math.ceil(n/1024)+' KB' : (n/1048576).toFixed(2)+' MB';
}
function toNumber(input) {
  const value=input.trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15));
  return /^[0-9]{3,4}$/.test(value)?Number(value):NaN;
}
function customPhone() {
  const a=item();
  const [width,height]=a.type==='phone'?dimensions(a):[a.w,a.h];
  sheet('مقاس لقطة الهاتف',
    '<p>أدخل العرض والارتفاع بالبكسل. يتحقّق التطبيق من حدود أبعاد لقطات الهاتف ونسبة الضلعين.</p>'+
    '<div class="fields"><label>العرض<input id="cw" dir="ltr" inputmode="numeric" maxlength="4" value="'+width+'"></label>'+
    '<label>الارتفاع<input id="ch" dir="ltr" inputmode="numeric" maxlength="4" value="'+height+'"></label></div>'+
    '<div class="note" role="alert" id="issue"></div>');
  function check() {
    const w=toNumber($('cw').value),h=toNumber($('ch').value);
    const issue=phoneIssue(w,h);
    $('issue').textContent=issue;
    apply.disabled=!!issue;
    return [w,h];
  }
  const apply=button('اعتماد المقاس',()=>{
    const values=check();
    if(apply.disabled)return;
    choose(a,'phone',values);dismiss();refresh();
  },$('content'));
  apply.className='primary';
  $('cw').oninput=$('ch').oninput=check;
  check();
  button('استخدام أبعاد الأصل',()=>{
    $('cw').value=a.w;$('ch').value=a.h;check();
  },$('content')).className='secondary';
}
$('original').onclick=()=>{
  const a=item(),[w,h]=dimensions(a),issue=phoneIssue(a.w,a.h);
  const match=w===a.w && h===a.h;
  const info=match?'تطابق أبعاد الأصل المقاس المختار.':geometry(a).scale>1.001?
    'سيتم تكبير الصورة. قد تقل حدّة التفاصيل.':'ستتغير أبعاد الصورة عند الحفظ.';
  sheet('فحص الصورة',
    '<h3>الأصل</h3><p dir="ltr" style="text-align:right">'+sizeText([a.w,a.h])+' px · '+fileSize(a.bytes)+'</p>'+
    '<h3>'+presets[a.type][0]+' · <bdi>'+sizeText([w,h])+' px</bdi></h3><p>'+info+'</p>'+
    (a.type==='phone'?'<h3>حدود أبعاد الهاتف</h3><p>'+(issue||'تقع أبعاد الأصل ضمن نطاق لقطات الهاتف. يُفضّل للترويج استخدام نسبة 9:16 أو 16:9.')+'</p>':'')+
    '<p>تُفحص صيغة الملف وحجمه عند التصدير. راجع المحتوى قبل رفعه إلى المتجر.</p>');
  if(a.type==='phone' && !issue && !match)
    button('الاحتفاظ بأبعاد الأصل',()=>{choose(a,'phone',[a.w,a.h]);dismiss();refresh();},$('content')).className='primary';
  button('العودة إلى المحرّر',dismiss,$('content')).className='secondary';
};
$('target').onclick=()=>{
  sheet('اختر القالب والمقاس','<p>يُطبّق اختيارك على الصورة الحالية ويعيد ضبط القص والخلفية.</p>');
  button('مقاس مخصّص للقطة هاتف',customPhone,$('content')).className='batch';
  for(const [type,p] of Object.entries(presets)) {
    p[4].forEach((d,v)=>{
      const on=item().type===type && item().variant===v;
      const b=button('<span>'+p[0]+(d[2]?' · '+d[2]:'')+'</span><bdi>'+sizeText(d)+'</bdi>',()=>{
        if(!on) choose(item(),type,v); dismiss(); refresh();
      },$('content'));
      b.className='option';pressed(b,on);
    });
  }
};
$('batch').onclick=()=>{
  const a=item();
  sheet('توحيد إعدادات الصور','<p>سيُطبّق قالب '+presets[a.type][0]+' بمقاس <bdi>'+sizeText(dimensions(a))+'</bdi> مع الخلفية والصيغة ونمط الاحتواء أو القص على '+items.length+' صور. سيعود موضع القص والتكبير في الصور الأخرى إلى الوضع الافتراضي.</p>');
  button('تطبيق على الكل',()=>{
    for(const other of items) {
      if(other===a) continue;
      choose(other,a.type,a.variant);
      Object.assign(other,{color:a.color,mode:a.mode,format:a.format});
    }
    dismiss(); toast('تم توحيد الإعدادات. راجع كل صورة قبل الحفظ.');
  },$('content')).className='primary';
  button('إلغاء',dismiss,$('content')).className='secondary';
};
$('reset').onclick=()=>{choose(item(),item().type,item().variant);refresh();};
for(const mode of ['fit','crop']) $(mode).onclick=()=>{
  if(item().mode!==mode)Object.assign(item(),{mode,x:.5,y:.5,zoom:1});
  refresh();
};
$('format').onchange=()=>item().format=$('format').value;
$('zoom').oninput=()=>{item().zoom=Number($('zoom').value);draw();};
$('custom').oninput=()=>{item().color=$('custom').value;palette();draw();};
function palette() {
  const el=$('swatches');el.innerHTML='';
  const colors={'#ffffff':'أبيض','#17152a':'داكن','#eae5ff':'بنفسجي فاتح','#c7f5e6':'نعناعي','#ffe2ce':'خوخي'};
  if(item().type==='icon') colors.transparent='شفافة';
  for(const [color,name] of Object.entries(colors)) {
    const b=button('',()=>{item().color=color;palette();draw();},el);
    b.className='color';b.setAttribute('aria-label',name);
    if(color==='transparent')b.classList.add('checker');else b.style.background=color;
    pressed(b,item().color===color);
  }
  const custom=!colors[item().color];
  $('custom').parentElement.classList.toggle('active',custom);
  $('custom').parentElement.style.background=custom?item().color:'';
}
function refresh() {
  const a=item(),crop=a.mode==='crop',isIcon=a.type==='icon';
  $('targetIcon').innerHTML=badge(a.type);
  $('label').textContent=presets[a.type][0];
  $('desc').textContent=sizeText(dimensions(a))+' px';
  $('original').innerHTML='<span>الأصل <bdi>'+sizeText([a.w,a.h])+' px · '+fileSize(a.bytes)+'</bdi></span><strong>فحص الصورة</strong>';
  $('tip').textContent=presets[a.type][5];
  $('zoomRow').hidden=!crop;
  $('zoom').value=a.zoom;
  $('preview').classList.toggle('drag',crop);
  pressed($('fit'),!crop);pressed($('crop'),crop);
  $('format').disabled=isIcon;
  for(const o of $('format').options) {
    o.disabled=o.hidden=(o.value==='icon')!==isIcon || (o.value==='png'&&!window.CompressionStream);
  }
  $('format').value=a.format;
  palette();draw();
}
function draw() {
  if(!current || !items.length)return;
  const a=item(),[w,h]=dimensions(a),stage=$('stage'),canvas=$('preview');
  const ratio=Math.min((stage.clientWidth-28)/w,(stage.clientHeight-28)/h);
  canvas.style.width=w*ratio+'px';canvas.style.height=h*ratio+'px';
  render(canvas,current,a,Math.min(1,ratio*window.devicePixelRatio));
  $('percent').textContent=Math.round(100*a.zoom)+'%';
  const warnings=[];
  if(geometry(a).scale>1.001) warnings.push('سيتم تكبير الأصل (\u2066'+sizeText([a.w,a.h])+'\u2069). قد تقلّ حدّة التفاصيل.');
  if(a.mode==='crop')warnings.push('اسحب الصورة داخل الإطار لضبط القص.');
  else if(Math.abs((a.w/a.h)/(w/h)-1)>.001) warnings.push('ستظهر هوامش لاختلاف الأبعاد. يمكنك تغيير القالب أو استخدام القص.');
  $('note').textContent=warnings.join(' ');
}
window.addEventListener('resize',draw);
let drag=null;
const preview=$('preview');
preview.onpointerdown=e=>{
  if(item().mode!=='crop')return;
  preview.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:item().x,top:item().y};
};
preview.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const a=item(),g=geometry(a),[w,h]=dimensions(a);
  const clamp=v=>Math.min(1,Math.max(0,v));
  if(g.width>w+.01)a.x=clamp(drag.left+(e.clientX-drag.x)*w/preview.clientWidth/(w-g.width));
  if(g.height>h+.01)a.y=clamp(drag.top+(e.clientY-drag.y)*h/preview.clientHeight/(h-g.height));
  draw();
};
preview.onlostpointercapture=()=>drag=null;
function asBase64(blob) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=reject;reader.readAsDataURL(blob);
  });
}
$('save').onclick=async()=>{
  if(busy)return;
  const stamp=Date.now(),saved=[],errors=[];
  if(window.Gallery && Gallery.beginBatch) Gallery.beginBatch();
  for(let i=0;i<items.length;i++) {
    loading('حفظ الصورة '+(i+1)+' من '+items.length);
    try {
      const a=items[i];
      const b=await exportImage(a,await decode(a.url));
      const name='GPC-StoreFit-Image-Resizer_'+a.type+'_'+stamp+'_'+(i+1)+(b.type==='image/png'?'.png':'.jpg');
      if(!window.Gallery || !Gallery.save(name,await asBase64(b))) throw new Error('تعذّر الحفظ. تحقق من المساحة المتاحة.');
      saved.push({name,size:b.size});
    } catch(e) {
      errors.push('الصورة '+(i+1)+' — '+(/[ء-ي]/.test(e.message)?e.message:'تعذّر تجهيزها. جرّب صورة أصغر.'));
    }
  }
  loading();
  sheet(errors.length?'نتيجة الحفظ':'تم الحفظ', (saved.length?'<div class="done">'+icon('check')+'</div><p class="result">الصور المحفوظة في المعرض: '+saved.length+'<br><bdi>Pictures/GPC StoreFit</bdi></p>':'')+
    saved.map(f=>'<div class="file"><span>'+f.name+'</span><small>'+fileSize(f.size)+'</small></div>').join('')+
    errors.map(e=>'<p>'+e+'</p>').join(''));
  if(saved.length && window.Gallery && Gallery.share)
    button(icon('share')+'مشاركة الصور المحفوظة',()=>Gallery.share(),$('content')).className='batch share';
  if(saved.length)button('تجهيز صور جديدة',clearAll,$('content')).className='primary';
  button('العودة إلى المحرّر',dismiss,$('content')).className=saved.length?'secondary':'primary';
};

const policy={
 en:'<h3>Privacy policy</h3><p>GPC StoreFit:Image Resizer processes selected images locally on your device. It does not collect, transmit or sell personal data or images, and does not use advertising, analytics or tracking SDKs.</p><h3>Image access and storage</h3><p>The app remembers your consent locally and requests it only until accepted. The app requests your consent before opening Android’s system picker to access photos and image files from your gallery or file manager. The system grants access only to images you select. You can decline or cancel selection; no broad storage or all-files permission is requested. Originals are not modified. Exported copies are saved in Pictures/GPC StoreFit using Android MediaStore. Temporary editing data stays in memory during the session. If you explicitly save a draft, images and settings are stored locally until you delete the draft or clear app data. ZIP exports are saved in Downloads. Language and theme preferences are stored locally.</p><h3>Video editing</h3><p>Selected videos and still images are processed locally. Video exports are saved in Movies/GPC StoreFit. Temporary video files are stored in the app cache during export; saved video drafts retain selected file references and editing settings locally. Clear app data to remove drafts and cached data. Exported files may remain after uninstalling.</p><h3>Sharing and deletion</h3><p>Sharing is optional and initiated by you through Android’s share menu. The receiving app handles shared data under its own policy. Delete exported images using your gallery or file manager; clearing app data or uninstalling removes app preferences, but exported images may remain.</p><h3>Internet and independence</h3><p>The app does not request internet permission or upload images to Google Play. It is independent and not affiliated with Google. </p><h3>Developer contact</h3><p>For privacy questions, support or requests concerning local app data, contact the app developer at <bdi>alijasiim@gmail.com</bdi>.</p>',
 ar:'<h3>سياسة الخصوصية</h3><p>يعالج تطبيق GPC StoreFit:Image Resizer الصور المختارة محلياً على جهازك. لا يجمع أو يرسل أو يبيع البيانات الشخصية أو الصور، ولا يستخدم أدوات الإعلانات أو التحليلات أو التتبع.</p><h3>الوصول إلى الصور والتخزين</h3><p>يحفظ التطبيق موافقتك محلياً ولا يكرر الطلب بعد قبولها. يطلب التطبيق موافقتك قبل فتح منتقي أندرويد للوصول إلى الصور وملفات الصور من الاستوديو أو مدير الملفات. يمنح النظام الوصول إلى الصور التي تختارها فقط. يمكنك رفض الطلب أو إلغاء الاختيار، ولا يطلب التطبيق صلاحية الوصول الشامل إلى التخزين أو جميع الملفات. لا تُعدّل الصور الأصلية. تُحفظ النسخ المصدّرة في Pictures/GPC StoreFit عبر MediaStore. تبقى بيانات التحرير المؤقتة في الذاكرة أثناء الجلسة. عند حفظ مسودة اختيارياً تُخزن الصور والإعدادات محلياً حتى حذفها أو مسح بيانات التطبيق. تُحفظ حزم ZIP في التنزيلات. تُحفظ تفضيلات اللغة والمظهر محلياً.</p><h3>تحرير الفيديو</h3><p>تُعالج الفيديوهات والصور المختارة محلياً. تُحفظ الفيديوهات المصدرة في Movies/GPC StoreFit. تُستخدم ملفات مؤقتة في ذاكرة التخزين المؤقت أثناء التصدير، وتحتفظ المسودات بمراجع الملفات وإعدادات التحرير محلياً. يمكن مسح بيانات التطبيق لحذف المسودات والملفات المؤقتة، وقد تبقى الملفات المصدرة بعد إزالة التطبيق.</p><h3>المشاركة والحذف</h3><p>المشاركة اختيارية وتبدأ بطلبك عبر قائمة مشاركة أندرويد. يخضع التعامل مع البيانات المشتركة لسياسة التطبيق المستلم. يمكنك حذف الصور المصدّرة من المعرض أو مدير الملفات. يؤدي مسح بيانات التطبيق أو إزالته إلى حذف تفضيلاته، وقد تبقى الصور المصدّرة.</p><h3>الإنترنت والاستقلالية</h3><p>لا يطلب التطبيق إذن الإنترنت ولا يرفع الصور إلى Google Play. التطبيق مستقل ولا يتبع Google. </p><h3>بيانات التواصل مع المطور</h3><p>للاستفسارات المتعلقة بالخصوصية أو الدعم أو البيانات المحلية للتطبيق، تواصل مع مطور التطبيق عبر البريد الإلكتروني: <bdi>alijasiim@gmail.com</bdi>.</p>'
};
function showPolicy(lang=language){
 sheet(lang==='ar'?'سياسة الخصوصية':'Privacy policy','<div data-no-translate dir="'+(lang==='ar'?'rtl':'ltr')+'">'+policy[lang]+(lang==='ar'?'<p>أدوات التسجيل الاختيارية تطلب موافقة أندرويد قبل تسجيل الشاشة، وإذن الميكروفون قبل تسجيل التعليق أو التعرف المحلي على الكلام. تحفظ المخرجات على الجهاز ولا يرسل التطبيق التسجيلات إلى خادم. قد تتضمن الشاشة المسجلة معلومات حساسة؛ راجعها قبل المشاركة.</p>':'<p>Optional recording tools request Android consent before screen capture and microphone permission before voice recording or on-device speech recognition. Outputs stay on the device; the app does not send recordings to a server. Review recorded screens for sensitive information before sharing.</p>')+'</div>');
 button('English / العربية',()=>showPolicy(lang==='ar'?'en':'ar'),$('content')).className='batch';
 button(language==='ar'?'الإعدادات':'Settings',showSettings,$('content')).className='secondary';
}
function showSettings(){
 const ar=language==='ar';
 sheet(ar?'الإعدادات':'Settings','<div data-no-translate><div class="row"><label for="languageChoice">'+(ar?'اللغة':'Language')+'</label><select id="languageChoice"><option value="en">English</option><option value="ar">العربية</option></select></div><div class="row"><label for="themeChoice">'+(ar?'المظهر':'Appearance')+'</label><select id="themeChoice"><option value="light">'+(ar?'فاتح':'Light')+'</option><option value="dark">'+(ar?'داكن':'Dark')+'</option></select></div></div>');
 $('languageChoice').value=language;$('themeChoice').value=theme;
 $('languageChoice').onchange=()=>{preference('language',$('languageChoice').value);if(window.Gallery && Gallery.reloadPage)Gallery.reloadPage();else location.reload();};
 $('themeChoice').onchange=()=>applyTheme($('themeChoice').value);
 button(ar?'سياسة الخصوصية':'Privacy policy',()=>showPolicy(),$('content')).className='batch';
 if(window.Diagnostics){button(ar?'تشخيص الأعطال':'Crash diagnostics',()=>{sheet(ar?'تشخيص الأعطال':'Crash diagnostics','<div id="diagText" data-no-translate></div>');$('diagText').textContent=Diagnostics.last()||(ar?'لا يوجد سجل عطل محفوظ.':'No saved crash report.');$('diagText').style.whiteSpace='pre-wrap';button(ar?'نسخ التقرير':'Copy report',()=>{Diagnostics.copy();toast(ar?'تم النسخ':'Copied');},$('content')).className='batch';},$('content')).className='batch';}
}
$('settings').onclick=showSettings;
$('settings').setAttribute('aria-label',language==='ar'?'الإعدادات':'Settings');
$('photoEdit').onclick=openPhotoEditor;
startLocalization();
$('photoEdit').textContent=language==='ar'?'✎ استوديو التصميم':'✎ Design studio';
const studioTr=(en,ar)=>language==='ar'?ar:en;
async function blankDesign(type){if(busy||items.length>=8)return;const c=document.createElement('canvas'),d=presets[type][4][0];c.width=d[0];c.height=d[1];if(type!=='icon'){c.getContext('2d').fillStyle='#ffffff';c.getContext('2d').fillRect(0,0,c.width,c.height);}const b=await encode(c,'image/png'),entry={url:URL.createObjectURL(b),w:c.width,h:c.height,bytes:b.size,thumb:(()=>{const t=document.createElement('canvas');const r=100/Math.max(c.width,c.height);t.width=Math.max(1,Math.round(c.width*r));t.height=Math.max(1,Math.round(c.height*r));t.getContext('2d').drawImage(c,0,0,t.width,t.height);const data=t.toDataURL();t.width=t.height=1;return data;})()};c.width=c.height=1;choose(entry,type);items.push(entry);$('home').hidden=true;$('editor').hidden=false;await select(items.length-1);await openPhotoEditor();}
function draftDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('storefit-projects',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function draftOp(mode,value){const db=await draftDB();try{return await new Promise((resolve,reject)=>{const t=db.transaction('drafts',mode),s=t.objectStore('drafts');let r=mode==='readonly'?s.get('latest'):value?s.put(value,'latest'):s.delete('latest');t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}finally{db.close();}}
async function saveDraft(){if(!items.length||busy)return;loading(studioTr('Saving draft…','حفظ المسودة…'));try{const data=[];for(const a of items){const {url,originalUrl,...meta}=a;const img=await decode(url),c=document.createElement('canvas');c.width=a.w;c.height=a.h;c.getContext('2d').drawImage(img,0,0);data.push({meta,blob:await encode(c,'image/png'),original:originalUrl?await (async()=>{const im=await decode(originalUrl),o=document.createElement('canvas');o.width=im.width;o.height=im.height;o.getContext('2d').drawImage(im,0,0);return encode(o,'image/png');})():null});c.width=c.height=1;}await draftOp('readwrite',data);toast(studioTr('Draft saved locally','تم حفظ المسودة محلياً'));}catch(e){toast(studioTr('Draft save failed','تعذر حفظ المسودة'));}finally{loading();}}
async function restoreDraft(){if(busy)return;if(items.length&&!confirm(studioTr('Replace current session?','استبدال الجلسة الحالية؟')))return;try{const data=await draftOp('readonly');if(!data||!data.length){toast(studioTr('No saved draft','لا توجد مسودة'));return;}clearAll();items=data.map(d=>({...d.meta,url:URL.createObjectURL(d.blob),originalUrl:d.original?URL.createObjectURL(d.original):undefined}));$('home').hidden=true;$('editor').hidden=false;await select(0);}catch(e){toast(studioTr('Cannot restore draft','تعذر استعادة المسودة'));}}
const toolDefs={
 'Restore local draft':['draft','undo','Restore a saved editing session','استعادة جلسة تحرير محفوظة'],
 'Delete local draft':['draft','trash','Remove the saved editing session','حذف جلسة التحرير المحفوظة'],
 'Create icon from scratch':['graphics','iconTool','Start with a blank 512 × 512 canvas','ابدأ بلوحة فارغة 512 × 512'],
 'Create feature graphic':['graphics','image','Design a 1024 × 500 banner','تصميم صورة ترويجية 1024 × 500'],
 'Video design studio':['video','videoTool','Edit, trim and export promotional videos','تحرير وقص وتصدير الفيديو الدعائي'],
 'Panoramic screenshots':['graphics','panorama','Split a continuous design across screenshots','تقسيم تصميم متصل إلى لقطات'],
 'Icon shape preview':['graphics','shapesTool','Compare icon masks and shapes','معاينة أشكال الأيقونة المختلفة'],
 'Automatic screenshot designer':['graphics','magic','Build matching store screenshot designs','إنشاء تصاميم موحدة للقطات المتجر'],
 'Adaptive icon assets':['graphics','layersTool','Export Android adaptive icon layers','تصدير طبقات الأيقونات التكيفية'],
 'Capture, audio & package tools':['video','micTool','Recording, subtitles and APK / AAB inspection','التسجيل والترجمة وتحليل الحزم'],
 'Publishing projects & store listing':['publish','folderTool','Manage assets, languages and store metadata','إدارة الملفات واللغات وبيانات المتجر'],
 'Play image validator':['publish','shieldTool','Check technical image requirements','فحص المتطلبات الفنية للصور']
};
Object.assign(shapes,{iconTool:'M7 3H17Q21 3 21 7V17Q21 21 17 21H7Q3 21 3 17V7Q3 3 7 3M12 7V17M7 12H17',videoTool:'M3 5H16V19H3ZM16 10L22 7V17L16 14',panorama:'M2 5H22V19H2ZM9 5V19M15 5V19',shapesTool:'M3 3H10V10H3ZM17.5 3A3.5 3.5 0 1 1 17.49 3M3 21L6.5 13L10 21ZM14 13H21V21H14Z',magic:'M3 21L15 9M12 12L15 15M18 2V8M15 5H21M5 3V7M3 5H7',layersTool:'M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16',micTool:'M9 3H15V13Q15 16 12 16Q9 16 9 13ZM5 11V13A7 7 0 0 0 19 13V11M12 20V22M8 22H16',folderTool:'M3 6H10L12 9H21V21H3ZM3 6V3H10L12 6H21V9',shieldTool:'M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6ZM8 12L11 15L16 9'});
const hubGroups={graphics:['Image & icon studio','استوديو الصور والأيقونات','#583adf','#e9e3ff'],video:['Video & capture','الفيديو والتسجيل','#3674ae','#deeffc'],publish:['Publishing tools','أدوات النشر','#22866a','#dff5ea'],draft:['Drafts','المسودات','#a06d28','#fff0d6']};
const hubGrid={};for(const [id,g] of Object.entries(hubGroups)){const section=document.createElement('section');section.className='hub-group';const title=document.createElement('h2');title.textContent=studioTr(g[0],g[1]);section.append(title);const grid=document.createElement('div');grid.className='hub-grid';section.append(grid);$('hubGroups').append(section);hubGrid[id]=grid;}
function openToolsHub(){if(busy)return;dismiss();$('home').hidden=true;$('editor').hidden=true;$('toolsHub').hidden=false;window.scrollTo(0,0);}
function closeToolsHub(){if(busy)return;dismiss();$('toolsHub').hidden=true;$('editor').hidden=!items.length;$('home').hidden=!!items.length;window.scrollTo(0,0);}
$('hubBack').onclick=closeToolsHub;$('hubTitle').textContent=studioTr('Tools studio','مركز الأدوات');$('hubHeading').textContent=studioTr('Create, design & publish','صمّم وجهّز وانشر');$('hubSubtitle').textContent=studioTr('All your creative and publishing tools in one place.','أدوات التصميم والنشر في مكان واحد.');$('hubPrivacy').textContent=studioTr('Your files stay on your device.','ملفاتك تبقى على جهازك.');
$('toolsEntry').innerHTML='<span class="badge">'+icon('grid')+'</span><span><strong>'+studioTr('Tools studio','مركز الأدوات')+'</strong><small>'+studioTr('Design, video and publishing tools','أدوات التصميم والفيديو والنشر')+'</small></span><i>'+icon('left')+'</i>';$('toolsEntry').onclick=openToolsHub;
let toolInvoking=false;
async function runTool(fn,leaveHub=false){if(busy||toolInvoking)return;toolInvoking=true;try{if(leaveHub)closeToolsHub();await fn();}catch(e){toast(studioTr('Unable to complete operation','تعذر إكمال العملية'));if(busy)loading();}finally{toolInvoking=false;}}
function studioButton(parent,en,ar,fn){if(parent===$('home')){const meta=toolDefs[en]||['publish','grid','',''];const group=hubGroups[meta[0]];const b=document.createElement('button');b.className='hub-card'+(en==='Delete local draft'?' danger':'');const badge=document.createElement('span');badge.className='badge';badge.style.color=group[2];badge.style.background=group[3];badge.innerHTML=icon(meta[1]);const title=document.createElement('strong');title.textContent=studioTr(en,ar);const desc=document.createElement('small');desc.textContent=studioTr(meta[2],meta[3]);b.append(badge,title,desc);b.onclick=()=>runTool(fn,en==='Restore local draft'||en.startsWith('Create '));hubGrid[meta[0]].append(b);return b;}const b=button(studioTr(en,ar),()=>runTool(fn),parent);b.className='batch';b.dataset.noTranslate='';return b;}

studioButton($('home'),'Restore local draft','استعادة المسودة',restoreDraft);
studioButton($('editor'),'Save local draft','حفظ المسودة',saveDraft);
studioButton($('home'),'Delete local draft','حذف المسودة',async()=>{try{await draftOp('readwrite',null);toast(studioTr('Draft deleted','تم حذف المسودة'));}catch(e){toast(studioTr('Delete failed','تعذر الحذف'));}});
studioButton($('editor'),'Check export requirements','فحص متطلبات التصدير',async()=>{if(busy)return;const lines=[];loading(studioTr('Checking…','جارٍ الفحص…'));try{for(const a of items){try{const b=await exportImage(a,await decode(a.url));lines.push(sizeText(dimensions(a))+' · '+b.type+' · '+fileSize(b.size)+' ✓');}catch(e){lines.push(sizeText(dimensions(a))+' ✗ '+e.message);}}}finally{loading();}sheet(studioTr('Technical export check','الفحص الفني للتصدير'),'<div id="studioCheck"></div>');$('studioCheck').textContent=lines.join('\\n');$('studioCheck').style.whiteSpace='pre-wrap';});
studioButton($('editor'),'Export ZIP','تصدير ZIP',async()=>{if(busy)return;loading(studioTr('Preparing ZIP…','تجهيز ZIP…'));try{if(!window.Gallery||!Gallery.beginZip)throw Error();if(!Gallery.beginZip())throw Error();for(let i=0;i<items.length;i++){const a=items[i],b=await exportImage(a,await decode(a.url));if(!Gallery.addZip(a.type+'_'+(i+1)+(b.type==='image/png'?'.png':'.jpg'),await asBase64(b)))throw Error();}if(!Gallery.finishZip())throw Error();toast(studioTr('ZIP saved in Downloads','تم حفظ ZIP في التنزيلات'));}catch(e){if(window.Gallery&&Gallery.cancelZip)Gallery.cancelZip();toast(studioTr('ZIP export failed','تعذر تصدير ZIP'));}finally{loading();}});

studioButton($('home'),'Create icon from scratch','تصميم أيقونة من الصفر',()=>blankDesign('icon'));
studioButton($('home'),'Create feature graphic','تصميم صورة ترويجية من الصفر',()=>blankDesign('feature'));

if(window.VideoStudio)studioButton($('home'),'Video design studio','استوديو تصميم الفيديو',()=>{if(!busy)VideoStudio.open();});

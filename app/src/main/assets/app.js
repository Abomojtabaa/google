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
  cleanSheet();
  delete $('title').dataset.noTranslate;$('title').textContent=title; $('content').innerHTML=html; $('content').scrollTop=0;
  $('shade').hidden=false; document.body.style.overflow='hidden';
  $('home').inert=$('editor').inert=true;
  $('close').focus({preventScroll:true});
}
function dismiss() {
  cleanSheet();$('shade').hidden=true;document.body.style.overflow='';
  $('home').inert=$('editor').inert=false;
}
function clearAll() {
  generation++;
  items.forEach(i=>{URL.revokeObjectURL(i.url);if(i.originalUrl)URL.revokeObjectURL(i.originalUrl);}); items=[];if(current)current.removeAttribute('src');current=null;index=0;
  $('thumbs').innerHTML='';$('preview').width=$('preview').height=1;
  dismiss();$('editor').hidden=true;$('home').hidden=false;window.scrollTo(0,0);
}
function goBack() {
  if(busy) return true;
  if(closePhotoEditor()) return true;
  if(!$('shade').hidden){dismiss();return true;}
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
  sheet(localText('Allow access to photos and files','السماح بالوصول إلى الصور والملفات'),
    '<div data-no-translate><p>'+localText('The app needs your permission to select images from your gallery, resize them and save new copies. Android will open its photo picker so you can grant access only to the images you choose. The app does not access all device files or upload them.','يحتاج التطبيق إلى إذنك لاختيار الصور من الاستوديو وتجهيزها وحفظ نسخ جديدة. سيعرض أندرويد منتقي الصور لتحديد الصور التي تسمح بالوصول إليها فقط. لا يتم الوصول إلى جميع ملفات جهازك أو رفعها إلى الإنترنت.')+'</p></div>');
  button(localText('Allow and choose images','السماح واختيار الصور'),()=>{
    localStorage.setItem('photoConsent','yes');dismiss();open();
  },$('content')).className='primary';
  button(localText('Cancel','إلغاء'),dismiss,$('content')).className='secondary';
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
 en:'<h3>Privacy policy</h3><p>GPC StoreFit:Image Resizer processes selected images locally on your device. It does not collect, transmit or sell personal data or images, and does not use advertising, analytics or tracking SDKs.</p><h3>Image access and storage</h3><p>The app remembers your consent locally and requests it only until accepted. The app requests your consent before opening Android’s system picker to access photos and image files from your gallery or file manager. The system grants access only to images you select. You can decline or cancel selection; no broad storage or all-files permission is requested. Originals are not modified. Exported copies are saved in Pictures/GPC StoreFit using Android MediaStore. Temporary editing data stays in memory during the session. ZIP exports are saved in Downloads. Language and theme preferences are stored locally.</p><h3>Sharing and deletion</h3><p>Sharing is optional and initiated by you through Android’s share menu. The receiving app handles shared data under its own policy. Delete exported images using your gallery or file manager; clearing app data or uninstalling removes app preferences, but exported images may remain.</p><h3>Internet and independence</h3><p>The app does not request internet permission or upload images to Google Play. It is independent and not affiliated with Google. </p><h3>Developer contact</h3><p>For privacy questions, support or requests concerning local app data, contact the app developer at <bdi>alijasiim@gmail.com</bdi>.</p>',
 ar:'<h3>سياسة الخصوصية</h3><p>يعالج تطبيق GPC StoreFit:Image Resizer الصور المختارة محلياً على جهازك. لا يجمع أو يرسل أو يبيع البيانات الشخصية أو الصور، ولا يستخدم أدوات الإعلانات أو التحليلات أو التتبع.</p><h3>الوصول إلى الصور والتخزين</h3><p>يحفظ التطبيق موافقتك محلياً ولا يكرر الطلب بعد قبولها. يطلب التطبيق موافقتك قبل فتح منتقي أندرويد للوصول إلى الصور وملفات الصور من الاستوديو أو مدير الملفات. يمنح النظام الوصول إلى الصور التي تختارها فقط. يمكنك رفض الطلب أو إلغاء الاختيار، ولا يطلب التطبيق صلاحية الوصول الشامل إلى التخزين أو جميع الملفات. لا تُعدّل الصور الأصلية. تُحفظ النسخ المصدّرة في Pictures/GPC StoreFit عبر MediaStore. تبقى بيانات التحرير المؤقتة في الذاكرة أثناء الجلسة. تُحفظ حزم ZIP في التنزيلات. تُحفظ تفضيلات اللغة والمظهر محلياً.</p><h3>المشاركة والحذف</h3><p>المشاركة اختيارية وتبدأ بطلبك عبر قائمة مشاركة أندرويد. يخضع التعامل مع البيانات المشتركة لسياسة التطبيق المستلم. يمكنك حذف الصور المصدّرة من المعرض أو مدير الملفات. يؤدي مسح بيانات التطبيق أو إزالته إلى حذف تفضيلاته، وقد تبقى الصور المصدّرة.</p><h3>الإنترنت والاستقلالية</h3><p>لا يطلب التطبيق إذن الإنترنت ولا يرفع الصور إلى Google Play. التطبيق مستقل ولا يتبع Google. </p><h3>بيانات التواصل مع المطور</h3><p>للاستفسارات المتعلقة بالخصوصية أو الدعم أو البيانات المحلية للتطبيق، تواصل مع مطور التطبيق عبر البريد الإلكتروني: <bdi>alijasiim@gmail.com</bdi>.</p>'
};
Object.assign(policy,{
 fr:'<h3>Politique de confidentialité</h3><p>GPC StoreFit:Image Resizer traite les images sélectionnées localement sur votre appareil. L’application ne collecte, ne transmet ni ne vend de données personnelles ou d’images et n’utilise aucun SDK publicitaire, analytique ou de suivi.</p><h3>Accès aux images et stockage</h3><p>Votre consentement est mémorisé localement. Le sélecteur Android donne accès uniquement aux images que vous choisissez. Vous pouvez refuser ou annuler. Aucun accès global aux fichiers n’est demandé. Les originaux ne sont pas modifiés. Les copies sont enregistrées dans Pictures/GPC StoreFit via MediaStore et les fichiers ZIP dans Téléchargements. Les données temporaires restent en mémoire pendant la session. Les préférences de langue et de thème sont conservées localement.</p><h3>Partage et suppression</h3><p>Le partage est facultatif et déclenché par vous via Android. L’application destinataire applique sa propre politique. Supprimez les exports dans la galerie ou le gestionnaire de fichiers. Effacer les données ou désinstaller l’application supprime les préférences, mais les fichiers exportés peuvent rester.</p><h3>Internet et indépendance</h3><p>Aucune permission Internet n’est demandée et aucune image n’est envoyée à Google Play. Cet outil est indépendant de Google.</p><h3>Contact du développeur</h3><p>Confidentialité et assistance : <bdi>alijasiim@gmail.com</bdi>.</p>',
 de:'<h3>Datenschutzerklärung</h3><p>GPC StoreFit:Image Resizer verarbeitet ausgewählte Bilder lokal auf Ihrem Gerät. Die App sammelt, übermittelt oder verkauft keine personenbezogenen Daten oder Bilder und nutzt keine Werbe-, Analyse- oder Tracking-SDKs.</p><h3>Bildzugriff und Speicherung</h3><p>Ihre Zustimmung wird lokal gespeichert. Die Android-Fotoauswahl erlaubt nur den Zugriff auf ausgewählte Bilder. Sie können ablehnen oder abbrechen. Ein umfassender Dateizugriff wird nicht angefordert. Originale bleiben unverändert. Kopien werden über MediaStore in Pictures/GPC StoreFit gespeichert, ZIP-Dateien in Downloads. Temporäre Bearbeitungsdaten verbleiben während der Sitzung im Speicher. Sprach- und Designeinstellungen werden lokal gespeichert.</p><h3>Teilen und Löschen</h3><p>Das Teilen ist freiwillig und wird von Ihnen über Android ausgelöst. Die empfangende App hat ihre eigene Datenschutzrichtlinie. Löschen Sie Exporte in der Galerie oder Dateiverwaltung. Das Löschen der App-Daten oder die Deinstallation entfernt Einstellungen; exportierte Dateien können erhalten bleiben.</p><h3>Internet und Unabhängigkeit</h3><p>Die App benötigt keine Internetberechtigung und lädt keine Bilder zu Google Play hoch. Sie ist unabhängig von Google.</p><h3>Kontakt zum Entwickler</h3><p>Datenschutz und Support: <bdi>alijasiim@gmail.com</bdi>.</p>',
 es:'<h3>Política de privacidad</h3><p>GPC StoreFit:Image Resizer procesa las imágenes seleccionadas localmente en tu dispositivo. No recopila, transmite ni vende datos personales o imágenes y no usa SDK de publicidad, análisis ni seguimiento.</p><h3>Acceso a imágenes y almacenamiento</h3><p>Tu consentimiento se guarda localmente. El selector de Android solo permite acceder a las imágenes elegidas. Puedes rechazar o cancelar. No se solicita acceso general a los archivos. Los originales no se modifican. Las copias se guardan mediante MediaStore en Pictures/GPC StoreFit y los ZIP en Descargas. Los datos temporales permanecen en memoria durante la sesión. Las preferencias de idioma y tema se guardan localmente.</p><h3>Compartir y eliminar</h3><p>Compartir es opcional y lo inicias tú mediante Android. La aplicación receptora aplica su propia política. Elimina las exportaciones en la galería o el gestor de archivos. Borrar los datos o desinstalar elimina las preferencias, pero los archivos exportados pueden permanecer.</p><h3>Internet e independencia</h3><p>La aplicación no solicita permiso de Internet ni sube imágenes a Google Play. Es independiente de Google.</p><h3>Contacto del desarrollador</h3><p>Privacidad y soporte: <bdi>alijasiim@gmail.com</bdi>.</p>'
});
function showPolicy(lang=language){
 if(!policy[lang])lang='en';
 const title=policy[lang].match(/<h3>(.*?)<\/h3>/)[1];
 sheet(title,'<div data-no-translate dir="'+(lang==='ar'?'rtl':'ltr')+'">'+policy[lang]+'</div>');
 $('title').dataset.noTranslate='';
 const picker=document.createElement('select');picker.dataset.noTranslate='';picker.setAttribute('aria-label',localText('Language','اللغة'));for(const [id,name] of Object.entries(supportedLanguages))picker.add(new Option(name,id));picker.value=lang;picker.onchange=()=>showPolicy(picker.value);$('content').append(picker);
 button(localText('Settings','الإعدادات'),showSettings,$('content')).className='secondary';
}
function showSettings(){
 sheet(localText('Settings','الإعدادات'),'<div data-no-translate><div class="row"><label for="languageChoice">'+localText('Language','اللغة')+'</label><select id="languageChoice"></select></div><div class="row"><label for="themeChoice">'+localText('Appearance','المظهر')+'</label><select id="themeChoice"><option value="light">'+localText('Light','فاتح')+'</option><option value="dark">'+localText('Dark','داكن')+'</option></select></div></div>');
 for(const [id,name] of Object.entries(supportedLanguages))$('languageChoice').add(new Option(name,id));
 $('languageChoice').value=language;$('themeChoice').value=theme;
 $('languageChoice').onchange=()=>{preference('language',$('languageChoice').value);if(window.Gallery&&Gallery.reloadPage)Gallery.reloadPage();else location.reload();};
 $('themeChoice').onchange=()=>applyTheme($('themeChoice').value);
 button(localText('Privacy policy','سياسة الخصوصية'),()=>showPolicy(),$('content')).className='batch';
}
$('settings').onclick=showSettings;
$('settings').setAttribute('aria-label',localText('Settings','الإعدادات'));
$('photoEdit').onclick=openPhotoEditor;
startLocalization();
$('photoEdit').textContent='✎ '+localText('Design studio','استوديو التصميم');
const studioTr=localText;
function studioButton(parent,en,ar,fn){const b=button(studioTr(en,ar),async()=>{if(busy)return;try{await fn();}catch(e){if(busy)loading();toast(studioTr('Unable to complete operation','تعذر إكمال العملية'));}},parent);b.className='batch';b.dataset.noTranslate='';return b;}
studioButton($('editor'),'Check export requirements','فحص متطلبات التصدير',async()=>{if(busy)return;const lines=[];loading(studioTr('Checking…','جارٍ الفحص…'));try{for(const a of items){try{const b=await exportImage(a,await decode(a.url));lines.push(sizeText(dimensions(a))+' · '+b.type+' · '+fileSize(b.size)+' ✓');}catch(e){lines.push(sizeText(dimensions(a))+' ✗ '+tr(e.message));}}}finally{loading();}sheet(studioTr('Technical export check','الفحص الفني للتصدير'),'<div id="studioCheck"></div>');$('studioCheck').textContent=lines.join('\\n');$('studioCheck').style.whiteSpace='pre-wrap';});
studioButton($('editor'),'Export ZIP','تصدير ZIP',async()=>{if(busy)return;loading(studioTr('Preparing ZIP…','تجهيز ZIP…'));try{if(!window.Gallery||!Gallery.beginZip)throw Error();if(!Gallery.beginZip())throw Error();for(let i=0;i<items.length;i++){const a=items[i],b=await exportImage(a,await decode(a.url));if(!Gallery.addZip(a.type+'_'+(i+1)+(b.type==='image/png'?'.png':'.jpg'),await asBase64(b)))throw Error();}if(!Gallery.finishZip())throw Error();toast(studioTr('ZIP saved in Downloads','تم حفظ ZIP في التنزيلات'));}catch(e){if(window.Gallery&&Gallery.cancelZip)Gallery.cancelZip();toast(studioTr('ZIP export failed','تعذر تصدير ZIP'));}finally{loading();}});


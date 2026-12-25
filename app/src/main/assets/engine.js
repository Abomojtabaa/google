'use strict';
// Each size is [width, height, optional variant]. Dimensions are always in pixels.
const portrait = [1080,1920], landscape = [1920,1080];
const tabletSizes = [[1440,2560],[2560,1440],portrait,landscape];
const tabletTip = 'للأجهزة اللوحية وChromebook، جهّز 4 لقطات على الأقل بنسبة 9:16 أو 16:9 تعرض واجهة الشاشة الكبيرة.';
const presets = {
  icon: ['أيقونة التطبيق','grid','#7040db','#f0ebff',[[512,512]],
    'مقاس ثابت. تُحفظ الأيقونة بصيغة PNG بقناة شفافية، بحد أقصى 1024 كيلوبايت. تجنّب إضافة زوايا دائرية أو ظل خارجي.'],
  feature: ['الصورة الترويجية','image','#d45322','#ffede4',[[1024,500]],
    'مقاس ثابت للصورة الترويجية (Feature graphic). ضع العناصر المهمة في المنتصف بعيدًا عن الحواف.'],
  phone: ['الهاتف','phone','#6942dd','#f0ebff',[portrait,landscape,[1440,2560],[2560,1440]],
    'اختر من 2 إلى 8 لقطات للهاتف. للترويج يُنصح بأربع لقطات للتطبيق أو ثلاث للعبة، بدقة 1080 بكسل على الأقل للضلع الأقصر.'],
  seven: ['جهاز لوحي 7 بوصات','tablet','#147b76','#def8f1',tabletSizes,tabletTip],
  ten: ['جهاز لوحي 10 بوصات','wide','#2d6dd5','#e4efff',tabletSizes,tabletTip],
  fold: ['الهاتف القابل للطي','fold','#be4b86','#ffe7f2',[[1440,1440,'الداخلية المربعة'],[1600,1200,'الداخلية العريضة'],[1200,1920,'الخارجية'],[1200,1600,'ألعاب'],[1920,1200,'ألعاب']],
    'للتطبيقات جهّز 3 إلى 8 لقطات تشمل الداخلية المربعة والداخلية العريضة والخارجية الطولية. استخدم لقطات حقيقية دون تمديد أو أشرطة سوداء.'],
  wear: ['الساعة الذكية','watch','#c16519','#fff0df',[[512,512],[384,384]],
    'لـ Wear OS استخدم لقطة مربعة للواجهة فقط، 384 بكسل على الأقل، من دون إطار جهاز أو خلفية إضافية أو شفافية.'],
  tv: ['التلفزيون','tv','#4652cf','#e9ecff',[landscape,[3840,2160]],
    'جهّز لقطة واحدة على الأقل لواجهة Android TV بالإضافة إلى بانر التلفزيون.'],
  banner: ['بانر التلفزيون','image','#147b76','#def8f1',[[1280,720]],
    'مقاس ثابت لبانر Android TV. احفظه دون شفافية.'],
  car: ['شاشة السيارة','car','#9453be','#f6e8ff',[[800,1280],[1024,768]],
    'عند تقديم لقطات Android Automotive OS جهّز لقطتين طوليتين ولقطتين عرضيتين بالمقاسات المحددة.'],
  xr: ['نظارات Android XR','xr','#3170b7','#e2f1ff',[[1920,1200],[2560,1600]],
    'جهّز من 4 إلى 8 لقطات بنسبة 8:5 لعرض تجربة Android XR.']
};
function phoneIssue(w,h) {
  const short=Math.min(w,h),long=Math.max(w,h);
  if (!Number.isInteger(w)||!Number.isInteger(h)||short<320||long>3840)
    return 'يجب أن يكون كل ضلع عددًا صحيحًا بين 320 و3840 بكسل.';
  if (long*10>short*23) return 'يجب ألّا يتجاوز الضلع الأطول 2.3 ضعف الضلع الأقصر.';
  return '';
}
function dimensions(item) {
  return Array.isArray(item.variant) ? item.variant : presets[item.type][4][item.variant];
}
function choose(item,type,variant) {
  const sizes = presets[type][4];
  if (Array.isArray(variant)) {
    if (type!=='phone' || phoneIssue(...variant)) throw Error('مقاس الهاتف غير صالح');
    variant=variant.slice();
  }
  if (variant === undefined) {
    variant = sizes.findIndex(s => (s[0]>s[1]) === (item.w>item.h));
    if (type === 'fold' && item.w < item.h) variant = 2;
    if (variant < 0) variant = 0;
  }
  Object.assign(item, {type,variant, mode:'fit', x:.5,y:.5,zoom:1,
    color:type==='icon'?'transparent':'#ffffff', format:type==='icon'?'icon':'auto'});
}
// Relative offsets keep the exact same crop when the preview is resized.
function geometry(item) {
  const [w,h] = dimensions(item);
  const scale = item.mode==='fit' ? Math.min(w/item.w,h/item.h) :
    Math.max(w/item.w,h/item.h)*item.zoom;
  const width=item.w*scale, height=item.h*scale;
  return {scale,width,height,left:(w-width)*item.x,top:(h-height)*item.y};
}
function render(canvas,img,item,ratio=1) {
  const [w,h]=dimensions(item), g=geometry(item);
  const cw=Math.max(1,Math.round(w*ratio)), ch=Math.max(1,Math.round(h*ratio));
  if (canvas.width!==cw) canvas.width=cw;
  if (canvas.height!==ch) canvas.height=ch;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(cw/w,0,0,ch/h,0,0);
  ctx.clearRect(0,0,w,h);
  if (item.color!=='transparent') {
    ctx.fillStyle=item.color;
    ctx.fillRect(0,0,w,h);
  }
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,g.left,g.top,g.width,g.height);
}

const crcTable=Uint32Array.from({length:256},(_,c)=>{
  for(let j=0;j<8;j++) c=(c&1)?0xedb88320^(c>>>1):c>>>1;
  return c;
});
function chunk(name,bytes) {
  const buf=new Uint8Array(bytes.length+12), dv=new DataView(buf.buffer);
  dv.setUint32(0,bytes.length);
  buf.set(new TextEncoder().encode(name),4);
  buf.set(bytes,8);
  let crc=0xffffffff;
  for(let i=4;i<buf.length-4;i++) crc=crcTable[(crc^buf[i])&255]^(crc>>>8);
  dv.setUint32(buf.length-4,crc^0xffffffff);
  return buf;
}
// Canvas PNGs may include an alpha channel even over an opaque background.
// Stream RGB scanlines in small blocks and explicitly set the PNG color type.
async function png(canvas,alpha,mask=255) {
  const {width:w,height:h}=canvas, ctx=canvas.getContext('2d');
  const header=new Uint8Array(13), dv=new DataView(header.buffer);
  dv.setUint32(0,w);
  dv.setUint32(4,h);
  header[8]=8;
  header[9]=alpha?6:2;
  const z=new CompressionStream('deflate'), writer=z.writable.getWriter();
  const compressed=new Response(z.readable).arrayBuffer();
  const stride=alpha?4:3;
  for (let y=0;y<h;y+=128) {
    const rows=Math.min(h-y,128);
    const pixels=ctx.getImageData(0,y,w,rows).data;
    const scan=new Uint8Array(rows*(1+stride*w));
    let out=0,src=0;
    for(let line=0;line<rows;line++) {
      scan[out++]=1; // Sub filter
      for(let x=0;x<w;x++,src+=4) {
        for(let c=0;c<stride;c++) {
          const bits=c===3?255:mask;
          scan[out++]=(pixels[src+c]&bits)-(x?(pixels[src+c-4]&bits):0);
        }
      }
    }
    await writer.write(scan);
  }
  await writer.close();
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',new Uint8Array(await compressed)),chunk('IEND',new Uint8Array())],{type:'image/png'});
}
function encode(canvas,type,quality) {
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('تعذّر ترميز الصورة')),type,quality));
}
async function exportImage(item,img) {
  const d=dimensions(item);
  if(!d||d.slice(0,2).some(v=>!Number.isInteger(v)||v<1||v>3840)|| (item.type==='phone'&&phoneIssue(...d)))throw Error('Invalid export dimensions');
  const canvas=document.createElement('canvas');
  try {
    render(canvas,img,item);
    if(item.type==='icon') {
      let b=await encode(canvas,'image/png');
      const header=new Uint8Array(await new Response(b.slice(0,26)).arrayBuffer());
      if (header[25]===6 && b.size<=1048576) return b;
      if (window.CompressionStream) {
        for(const mask of [255,252,240]) {
          b=await png(canvas,true,mask);
          if(b.size<=1048576) return b;
        }
      }
      throw new Error('تعذّر تجهيز الأيقونة ضمن حد 1024 كيلوبايت. جرّب صورة أبسط.');
    }
    if (item.format!=='jpg' && window.CompressionStream) {
      const b=await png(canvas,false);
      if (b.size<=8000000) return b;
      if (item.format==='png') throw new Error('حجم PNG أكبر من 8 ميغابايت. اختر الحفظ التلقائي.');
    }
    for (const q of [item.jpegQuality||.97,.92,.85,.75,.6].filter(q=>q<=(item.jpegQuality||.97))) {
      const b=await encode(canvas,'image/jpeg',q);
      if(b.size<=8000000) return b;
    }
    throw new Error('الحجم أكبر من 8 ميغابايت.');
  } finally {canvas.width=canvas.height=1;}
}

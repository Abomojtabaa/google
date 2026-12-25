package io.abomojtabaa.miqas;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.graphics.Color;
import android.media.MediaMetadataRetriever;
import android.view.*;
import android.widget.*;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.effect.Presentation;
import androidx.media3.effect.RgbAdjustment;
import androidx.media3.effect.Contrast;
import androidx.media3.effect.HslAdjustment;
import androidx.media3.transformer.*;
import java.io.*;
import java.util.*;

@androidx.media3.common.util.UnstableApi
public class VideoStudioActivity extends Activity {
    private boolean ar,dark;
    private LinearLayout root,controls;
    private VideoView preview;
    private TextView status;
    private EditText start,end;
    private Spinner size;
    private CheckBox mute,crop;
    private SeekBar brightness,contrast,saturation;
    private Button export,cancel;
    private Uri source;
    private EditText caption, captionStart, captionEnd;
    private Spinner quality;
    private CheckBox frame;
    private final ArrayList<Uri> clips=new ArrayList<>();
    private boolean appendClip;
    private TextView timeline;
    private Spinner font, speed;
    private SeekBar volume;
    private EditText extraCaption;
    private LinearLayout layersPanel;
    private final ArrayList<EditText[]> textLayers=new ArrayList<>();
    private Spinner frameStyle;
    private Spinner fps;
    private SeekBar zoom, panX, panY;
    private TextView position;
    private SeekBar scrub;
    private final Runnable playhead=new Runnable(){public void run(){if(isDestroyed())return;if(preview!=null&&scrub!=null){int total=preview.getDuration();if(total>0){scrub.setMax(total);scrub.setProgress(preview.getCurrentPosition());position.setText(String.format(java.util.Locale.US,"%.1f / %.1f s",preview.getCurrentPosition()/1000f,total/1000f));}}handler.postDelayed(this,250);}};
    private TextView technical;
    private final java.util.concurrent.ExecutorService thumbnails=java.util.concurrent.Executors.newSingleThreadExecutor();
    private Uri backdropUri;
    private Spinner transition;
    private boolean previewExport;
    private File previewFile;
    private LinearLayout timelineButtons;
    private int expectedWidth,expectedHeight;
    private boolean imagePick;
    private final Set<Uri> stills=new HashSet<>();
    private long duration;
    private Transformer transformer;
    private File output;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private String t(String en,String arab){return ar?arab:en;}
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private TextView label(String s){TextView v=new TextView(this);v.setText(s);v.setTextSize(15);v.setTextColor(dark?Color.WHITE:Color.rgb(32,28,48));return v;}
    private Button button(String s,Runnable r){Button b=new Button(this);b.setText(s);b.setOnClickListener(v->r.run());return b;}
    private EditText number(String hint){EditText e=new EditText(this);e.setHint(hint);e.setInputType(android.text.InputType.TYPE_CLASS_NUMBER|android.text.InputType.TYPE_NUMBER_FLAG_DECIMAL);controls.addView(e);return e;}
    private SeekBar slider(String name){TextView l=label(name+" 0");controls.addView(l);SeekBar b=new SeekBar(this);b.setMax(200);b.setProgress(100);b.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar s,int p,boolean u){l.setText(name+" "+(p-100));}public void onStartTrackingTouch(SeekBar s){}public void onStopTrackingTouch(SeekBar s){}});controls.addView(b);return b;}
    @Override public void onCreate(Bundle state){super.onCreate(state);
        ar=getSharedPreferences("appearance",0).getBoolean("arabic",false);dark=getSharedPreferences("appearance",0).getBoolean("dark",false);
        root=new LinearLayout(this);root.setOrientation(1);root.setPadding(dp(12),dp(12),dp(12),dp(12));root.setBackgroundColor(dark?0xff171522:0xfff7f7fc);root.setLayoutDirection(ar?View.LAYOUT_DIRECTION_RTL:View.LAYOUT_DIRECTION_LTR);
        if(Build.VERSION.SDK_INT>=30){getWindow().setDecorFitsSystemWindows(false);root.setOnApplyWindowInsetsListener((v,i)->{android.graphics.Insets b=i.getInsets(WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(b.left+dp(12),b.top+dp(12),b.right+dp(12),b.bottom+dp(12));return WindowInsets.CONSUMED;});}
        LinearLayout header=new LinearLayout(this);header.addView(button(t("Back","رجوع"),()->finish()));TextView title=label(t("Video design studio","استوديو تصميم الفيديو"));title.setGravity(Gravity.CENTER);header.addView(title,new LinearLayout.LayoutParams(0,-1,1));root.addView(header);
        preview=new VideoView(this);root.addView(preview,new LinearLayout.LayoutParams(-1,0,1));MediaController mc=new MediaController(this);mc.setAnchorView(preview);preview.setMediaController(mc);position=label("0.0 s");root.addView(position);scrub=new SeekBar(this);root.addView(scrub);scrub.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar b,int v,boolean user){if(user)preview.seekTo(v);}public void onStartTrackingTouch(SeekBar b){}public void onStopTrackingTouch(SeekBar b){}});handler.post(playhead);
        ScrollView scroll=new ScrollView(this);controls=new LinearLayout(this);controls.setOrientation(1);scroll.addView(controls);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
        controls.addView(button(t("Choose video","اختيار فيديو"),()->{appendClip=false;pick();}));
        controls.addView(button(t("Append clip","إضافة مقطع"),()->{appendClip=true;pick();}));
        timeline=label("");controls.addView(timeline);timelineButtons=new LinearLayout(this);timelineButtons.setOrientation(1);controls.addView(timelineButtons);
        controls.addView(button(t("Add still image (3 seconds)","إضافة صورة ثابتة (3 ثوان)"),()->{if(source==null||transformer!=null)return;imagePick=true;startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),72);}));
        controls.addView(button(t("Move last clip earlier","تقديم المقطع الأخير"),()->{if(transformer==null&&clips.size()>2){Collections.swap(clips,clips.size()-1,clips.size()-2);updateTimeline();}}));
        controls.addView(button(t("Remove last clip","حذف آخر مقطع"),()->{if(transformer==null&&clips.size()>1){clips.remove(clips.size()-1);updateTimeline();}}));
        controls.addView(button(t("Save draft","حفظ مسودة"),this::saveDraft));
        controls.addView(button(t("Restore draft","استعادة مسودة"),this::restoreDraft));
        controls.addView(button(t("Delete saved draft","حذف المسودة المحفوظة"),()->{if(transformer==null)new android.app.AlertDialog.Builder(this).setMessage(t("Delete saved draft?","حذف المسودة المحفوظة؟")).setPositiveButton(android.R.string.ok,(dialog,which)->{getSharedPreferences("videoDraft",0).edit().clear().apply();status.setText(t("Draft deleted","تم حذف المسودة"));}).setNegativeButton(android.R.string.cancel,null).show();}));
        status=label(t("Select a video from your gallery","اختر فيديو من المعرض"));controls.addView(status);
        controls.addView(label(t("Export template (recommended YouTube sizes)","قالب التصدير (مقاسات يوتيوب المقترحة)")));
        size=new Spinner(this);size.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"1920 × 1080 · 16:9","1080 × 1920 · 9:16","1080 × 1080 · 1:1","1280 × 720 · 16:9"}));controls.addView(size);
        start=number(t("Start in seconds","البداية بالثواني"));end=number(t("End in seconds","النهاية بالثواني"));start.setText("0");
        mute=new CheckBox(this);mute.setText(t("Mute audio","كتم الصوت"));mute.setTextColor(dark?Color.WHITE:Color.BLACK);controls.addView(mute);
        crop=new CheckBox(this);crop.setText(t("Crop to fill","قص لملء الإطار"));crop.setTextColor(dark?Color.WHITE:Color.BLACK);controls.addView(crop);
        zoom=slider(t("Zoom","التكبير"));panX=slider(t("Horizontal pan","التحريك الأفقي"));panY=slider(t("Vertical pan","التحريك العمودي"));brightness=slider(t("Brightness","السطوع"));contrast=slider(t("Contrast","التباين"));saturation=slider(t("Saturation","التشبع"));
        caption=new EditText(this);caption.setHint(t("Caption","النص"));controls.addView(caption);
        captionStart=number(t("Caption start (s)","بداية النص بالثواني"));captionStart.setText("0");
        captionEnd=number(t("Caption end (s)","نهاية النص بالثواني"));captionEnd.setText("99999");
        layersPanel=new LinearLayout(this);layersPanel.setOrientation(1);controls.addView(layersPanel);controls.addView(button(t("Add timed text layer","إضافة طبقة نص بتوقيت مستقل"),()->addLayer("","0","5","#ffffff","48")));extraCaption=new EditText(this);extraCaption.setHint(t("Additional caption","نص إضافي"));controls.addView(extraCaption);
        font=new Spinner(this);font.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"sans-serif","serif","monospace","sans-serif-condensed"}));controls.addView(font);
        speed=new Spinner(this);speed.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"1×","0.5×","1.5×","2×"}));controls.addView(label(t("Playback speed","سرعة الفيديو")));controls.addView(speed);
        volume=new SeekBar(this);volume.setMax(100);volume.setProgress(100);controls.addView(label(t("Audio volume","مستوى الصوت")));controls.addView(volume);
        frameStyle=new Spinner(this);frameStyle.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{t("Dark frame","إطار داكن"),t("Light frame","إطار فاتح"),t("Blue gradient frame","إطار متدرج أزرق"),t("Phone bezel","إطار هاتف"),t("Tablet bezel","إطار جهاز لوحي")}));controls.addView(frameStyle);
        fps=new Spinner(this);fps.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"24 fps","30 fps","60 fps"}));fps.setSelection(1);controls.addView(label(t("Output frame rate (still images)","معدل إطارات الصور الثابتة")));controls.addView(fps);technical=label("");controls.addView(technical);
        controls.addView(button(t("Choose frame background image","اختيار صورة خلفية الإطار"),()->{if(transformer==null)startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),73);}));
        controls.addView(button(t("Clear frame background","إزالة صورة الخلفية"),()->backdropUri=null));
        transition=new Spinner(this);transition.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{t("Cut","قطع مباشر"),t("Fade through black","تلاشي عبر الأسود"),t("Fade through white","تلاشي عبر الأبيض")}));controls.addView(transition);
        frame=new CheckBox(this);frame.setText(t("Inset video frame","إطار داخلي للفيديو"));controls.addView(frame);
        quality=new Spinner(this);quality.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"High · 12 Mbps","Medium · 6 Mbps","Small · 3 Mbps"}));controls.addView(quality);
        controls.addView(button(t("Save thumbnail","حفظ صورة مصغرة"),this::thumbnail));
        controls.addView(button(t("Render edited preview","معاينة الفيديو المعدل"),()->{if(source!=null&&transformer==null){previewExport=true;render();}}));
        export=button(t("Export MP4","تصدير MP4"),()->{previewExport=false;render();});export.setEnabled(false);controls.addView(export);
        cancel=button(t("Cancel export","إلغاء التصدير"),this::cancelExport);cancel.setEnabled(false);controls.addView(cancel);
        setContentView(root);immersive();
    }
    private void immersive(){if(Build.VERSION.SDK_INT>=30){WindowInsetsController c=getWindow().getInsetsController();if(c!=null){c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}}else getWindow().getDecorView().setSystemUiVisibility(5894);}
    @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
    private void pick(){if(transformer!=null)return;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("video/*").addCategory(Intent.CATEGORY_OPENABLE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);try{startActivityForResult(i,71);}catch(ActivityNotFoundException e){startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("video/*").addCategory(Intent.CATEGORY_OPENABLE),71);}}
    @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);if(req==73){if(result==RESULT_OK&&data!=null&&data.getData()!=null){backdropUri=data.getData();try{getContentResolver().takePersistableUriPermission(backdropUri,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}frame.setChecked(true);status.setText(t("Background selected","تم اختيار الخلفية"));}return;}if(req==72){imagePick=false;if(result==RESULT_OK&&data!=null&&data.getData()!=null){Uri u=data.getData();try{getContentResolver().takePersistableUriPermission(u,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}stills.add(u);clips.add(u);updateTimeline();}return;}if(req!=71||result!=RESULT_OK||data==null||data.getData()==null)return;Uri u=data.getData();try(MediaMetadataRetriever r=new MediaMetadataRetriever()){r.setDataSource(this,u);duration=Long.parseLong(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));if(duration<=0)throw new IOException();try{getContentResolver().takePersistableUriPermission(u,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}
        if(appendClip&&source!=null){try(MediaMetadataRetriever first=new MediaMetadataRetriever()){first.setDataSource(this,source);duration=Long.parseLong(first.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));}clips.add(u);updateTimeline();return;}
        clips.clear();stills.clear();clips.add(u);updateTimeline();source=u;start.setText("0");end.setText(String.valueOf(duration/1000.0));status.setText(t("Duration: ","المدة: ")+duration/1000.0+" s");preview.setVideoURI(u);preview.setOnPreparedListener(p->preview.seekTo(1));export.setEnabled(true);}catch(Exception e){source=null;export.setEnabled(false);status.setText(t("Unable to open video","تعذر فتح الفيديو"));}}
    private void render(){if(source==null||transformer!=null)return;try{
        long from=Math.round(Double.parseDouble(start.getText().toString())*1000),to=Math.round(Double.parseDouble(end.getText().toString())*1000);if(from<0||to<=from||to>duration)throw new IllegalArgumentException(t("Invalid trim range","نطاق القص غير صالح"));
        int[][] sizes={{1920,1080},{1080,1920},{1080,1080},{1280,720}};int[] d=sizes[size.getSelectedItemPosition()];expectedWidth=d[0];expectedHeight=d[1];
        MediaItem item=new MediaItem.Builder().setUri(source).setClippingConfiguration(new MediaItem.ClippingConfiguration.Builder().setStartPositionMs(from).setEndPositionMs(to).build()).build();
        java.util.List<androidx.media3.common.Effect> effects=new ArrayList<>();
        effects.add(Presentation.createForWidthAndHeight(d[0],d[1],crop.isChecked()?Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP:Presentation.LAYOUT_SCALE_TO_FIT));
        float z=1f+zoom.getProgress()/100f-1f;z=Math.max(.25f,z);final float scale=z,tx=(panX.getProgress()-100)/100f,ty=(panY.getProgress()-100)/100f;effects.add((androidx.media3.effect.MatrixTransformation)timeUs->{android.graphics.Matrix matrix=new android.graphics.Matrix();matrix.setScale(scale,scale);matrix.postTranslate(tx,ty);return matrix;});float gain=1f+(brightness.getProgress()-100)/100f;
        effects.add(new RgbAdjustment.Builder().setRedScale(gain).setGreenScale(gain).setBlueScale(gain).build());
        effects.add(new Contrast((contrast.getProgress()-100)/100f));
        effects.add(new HslAdjustment.Builder().adjustSaturation(saturation.getProgress()-100).build());
        if(frame.isChecked()){
            effects.add(new androidx.media3.effect.ScaleAndRotateTransformation.Builder().setScale(.85f,.85f).build());
            android.graphics.Bitmap border=android.graphics.Bitmap.createBitmap(d[0],d[1],android.graphics.Bitmap.Config.ARGB_8888);
            android.graphics.Canvas canvas=new android.graphics.Canvas(border);android.graphics.Paint paint=new android.graphics.Paint(3);
            int style=frameStyle.getSelectedItemPosition();paint.setColor(style==1?0xffeeeeee:0xff20202a);
            if(style==2)paint.setShader(new android.graphics.LinearGradient(0,0,d[0],d[1],0xff16366e,0xff32c7df,android.graphics.Shader.TileMode.CLAMP));
            float x=d[0]*.075f,y=d[1]*.075f;
            if(backdropUri!=null){android.graphics.Bitmap bg=android.graphics.ImageDecoder.decodeBitmap(android.graphics.ImageDecoder.createSource(getContentResolver(),backdropUri),(decoder,info,src)->{decoder.setAllocator(android.graphics.ImageDecoder.ALLOCATOR_SOFTWARE);decoder.setTargetSize(d[0],d[1]);});canvas.drawBitmap(bg,null,new android.graphics.Rect(0,0,d[0],d[1]),null);bg.recycle();paint.setShader(null);paint.setColor(Color.TRANSPARENT);paint.setXfermode(new android.graphics.PorterDuffXfermode(android.graphics.PorterDuff.Mode.CLEAR));canvas.drawRect(x,y,d[0]-x,d[1]-y,paint);paint.setXfermode(null);}else{canvas.drawRect(0,0,d[0],y,paint);canvas.drawRect(0,d[1]-y,d[0],d[1],paint);canvas.drawRect(0,y,x,d[1]-y,paint);canvas.drawRect(d[0]-x,y,d[0],d[1]-y,paint);}
            if(style>=3){paint.setShader(null);paint.setColor(0xff111218);paint.setStyle(android.graphics.Paint.Style.STROKE);paint.setStrokeWidth(Math.max(4,d[0]*.012f));canvas.drawRoundRect(x-paint.getStrokeWidth()/2,y-paint.getStrokeWidth()/2,d[0]-x+paint.getStrokeWidth()/2,d[1]-y+paint.getStrokeWidth()/2,style==3?24:12,style==3?24:12,paint);paint.setStyle(android.graphics.Paint.Style.FILL);paint.setColor(0xff777982);canvas.drawRoundRect(d[0]*.45f,y*.45f,d[0]*.55f,y*.58f,8,8,paint);}effects.add(new androidx.media3.effect.OverlayEffect(com.google.common.collect.ImmutableList.of(androidx.media3.effect.BitmapOverlay.createStaticBitmapOverlay(border))));
        }
        final String words=caption.getText().toString()+"\n"+extraCaption.getText().toString();
        final String family=font.getSelectedItem().toString();
        final long cs=Math.round(Double.parseDouble(captionStart.getText().toString())*1000000),ce=Math.round(Double.parseDouble(captionEnd.getText().toString())*1000000);
        if(!words.trim().isEmpty()){if(cs<0||ce<=cs)throw new IllegalArgumentException(t("Invalid caption timing","توقيت النص غير صالح"));
          androidx.media3.effect.TextOverlay overlay=new androidx.media3.effect.TextOverlay(){
            @Override public android.text.SpannableString getText(long timeUs){
              android.text.SpannableString text=new android.text.SpannableString(timeUs>=cs&&timeUs<ce?words:"");
              if(text.length()>0){text.setSpan(new android.text.style.ForegroundColorSpan(Color.WHITE),0,text.length(),0);text.setSpan(new android.text.style.TypefaceSpan(family),0,text.length(),0);text.setSpan(new android.text.style.AbsoluteSizeSpan(48),0,text.length(),0);text.setSpan(new android.text.style.BackgroundColorSpan(0x99000000),0,text.length(),0);}return text;
            }
          };
          effects.add(new androidx.media3.effect.OverlayEffect(com.google.common.collect.ImmutableList.of(overlay)));
        }
        for(EditText[] fields:textLayers){
            final String content=fields[0].getText().toString();final long begin=Math.round(Double.parseDouble(fields[1].getText().toString())*1000000),finish=Math.round(Double.parseDouble(fields[2].getText().toString())*1000000);final int rawColor=Color.parseColor(fields[3].getText().toString()),px=Integer.parseInt(fields[4].getText().toString());final float lx=Float.parseFloat(fields[5].getText().toString()),ly=Float.parseFloat(fields[6].getText().toString()),opacity=Float.parseFloat(fields[7].getText().toString()),rotation=Float.parseFloat(fields[8].getText().toString());final String layerFont=fields[9].getText().toString();if(!Float.isFinite(lx)||!Float.isFinite(ly)||!Float.isFinite(opacity)||!Float.isFinite(rotation)||Math.abs(lx)>1||Math.abs(ly)>1||opacity<0||opacity>100)throw new IllegalArgumentException(t("Invalid layer position or opacity","موضع أو شفافية غير صالحة"));final int color=(rawColor&0xffffff)|(Math.round(opacity*2.55f)<<24);
            if(begin<0||finish<=begin||px<8||px>200)throw new IllegalArgumentException(t("Invalid text layer","طبقة نص غير صالحة"));
            androidx.media3.effect.TextOverlay layer=new androidx.media3.effect.TextOverlay(){@Override public androidx.media3.effect.OverlaySettings getOverlaySettings(long us){return new androidx.media3.effect.StaticOverlaySettings.Builder().setBackgroundFrameAnchor(lx,ly).setRotationDegrees(rotation).build();}@Override public android.text.SpannableString getText(long us){android.text.SpannableString v=new android.text.SpannableString(us>=begin&&us<finish?content:"");if(v.length()>0){v.setSpan(new android.text.style.ForegroundColorSpan(color),0,v.length(),0);v.setSpan(new android.text.style.AbsoluteSizeSpan(px),0,v.length(),0);v.setSpan(new android.text.style.TypefaceSpan(layerFont),0,v.length(),0);}return v;}};
            effects.add(new androidx.media3.effect.OverlayEffect(com.google.common.collect.ImmutableList.of(layer)));
        }
        float rate=new float[]{1f,.5f,1.5f,2f}[speed.getSelectedItemPosition()];
        androidx.media3.common.audio.SpeedProvider provider=new androidx.media3.common.audio.SpeedProvider(){public float getSpeed(long timeUs){return rate;}public long getNextSpeedChangeTimeUs(long timeUs){return androidx.media3.common.C.TIME_UNSET;}};
        ArrayList<androidx.media3.common.audio.AudioProcessor> audio=new ArrayList<>();
        if(rate!=1f){android.util.Pair<androidx.media3.common.audio.AudioProcessor,androidx.media3.common.Effect> pair=Effects.createExperimentalSpeedChangingEffect(provider);audio.add(pair.first);effects.add(pair.second);}
        audio.add(new VolumeProcessor(volume.getProgress()/100f));
        EditedMediaItem edited=new EditedMediaItem.Builder(item).setRemoveAudio(mute.isChecked()).setEffects(new Effects(audio,clipEffects(effects,to-from,rate))).build();
        output=new File(getCacheDir(),"video-"+System.currentTimeMillis()+".mp4");
        int bitrate=new int[]{12000000,6000000,3000000}[quality.getSelectedItemPosition()];
        DefaultEncoderFactory encoder=new DefaultEncoderFactory.Builder(this).setRequestedVideoEncoderSettings(new VideoEncoderSettings.Builder().setBitrate(bitrate).build()).build();
        transformer=new Transformer.Builder(this).setEncoderFactory(encoder).setVideoMimeType(MimeTypes.VIDEO_H264).setAudioMimeType(MimeTypes.AUDIO_AAC).addListener(new Transformer.Listener(){
            @Override public void onCompleted(Composition c,ExportResult r){transformer=null;handler.removeCallbacks(progress);if(previewExport){preview.stopPlayback();if(previewFile!=null)previewFile.delete();previewFile=output;output=null;previewExport=false;preview.setVideoURI(Uri.fromFile(previewFile));preview.start();export.setEnabled(true);cancel.setEnabled(false);status.setText(t("Edited preview — not exported","معاينة معدلة — لم يتم التصدير"));}else publish();}
            @Override public void onError(Composition c,ExportResult r,ExportException e){fail(e.getMessage());}
        }).build();
        preview.pause();export.setEnabled(false);cancel.setEnabled(true);ArrayList<EditedMediaItem> sequence=new ArrayList<>();sequence.add(edited);
        for(int i=1;i<clips.size();i++){Uri u=clips.get(i);boolean still=stills.contains(u);MediaItem media=still?new MediaItem.Builder().setUri(u).setImageDurationMs(3000).build():MediaItem.fromUri(u);EditedMediaItem.Builder b=new EditedMediaItem.Builder(media).setRemoveAudio(mute.isChecked()).setEffects(new Effects(audio,clipEffects(effects,still?3000:clipDuration(u),rate)));if(still)b.setFrameRate(new int[]{24,30,60}[fps.getSelectedItemPosition()]);sequence.add(b.build());}
        if(sequence.size()==1)transformer.start(edited,output.getAbsolutePath());
        else transformer.start(new Composition.Builder(new EditedMediaItemSequence.Builder(sequence).build()).build(),output.getAbsolutePath());handler.post(progress);
    }catch(Exception e){fail(e.getMessage());}}
    private final Runnable progress=new Runnable(){public void run(){if(transformer==null)return;ProgressHolder p=new ProgressHolder();int state=transformer.getProgress(p);status.setText(t("Exporting… ","جارٍ التصدير… ")+(state==Transformer.PROGRESS_STATE_AVAILABLE?p.progress+"%":""));handler.postDelayed(this,500);}};
    private void publish(){final File f=output;output=null;status.setText(t("Saving…","جارٍ الحفظ…"));cancel.setEnabled(false);new Thread(()->{Uri uri=null;try{try(MediaMetadataRetriever check=new MediaMetadataRetriever()){check.setDataSource(f.getAbsolutePath());int w=Integer.parseInt(check.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)),hh=Integer.parseInt(check.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT));if(w!=expectedWidth||hh!=expectedHeight||f.length()==0)throw new IOException("Unexpected output dimensions: "+w+"x"+hh);final String report=w+" × "+hh+" · "+check.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)+" ms · "+(f.length()/1024)+" KiB";runOnUiThread(()->technical.setText(report));}ContentValues v=new ContentValues();v.put(MediaStore.Video.Media.DISPLAY_NAME,"StoreFit-"+System.currentTimeMillis()+".mp4");v.put(MediaStore.Video.Media.MIME_TYPE,"video/mp4");v.put(MediaStore.Video.Media.RELATIVE_PATH,Environment.DIRECTORY_MOVIES+"/GPC StoreFit");v.put(MediaStore.Video.Media.IS_PENDING,1);uri=getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI,v);if(uri==null)throw new IOException();try(InputStream in=new FileInputStream(f);OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException();byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}v.clear();v.put(MediaStore.Video.Media.IS_PENDING,0);getContentResolver().update(uri,v,null,null);runOnUiThread(()->{status.setText(t("Saved in Movies/GPC StoreFit","تم الحفظ في مجلد الفيديوهات GPC StoreFit"));export.setEnabled(source!=null);});}catch(Exception e){if(uri!=null)getContentResolver().delete(uri,null,null);runOnUiThread(()->fail(e.getMessage()));}finally{if(f!=null)f.delete();}}).start();}
    private long clipDuration(Uri u)throws Exception{try(MediaMetadataRetriever r=new MediaMetadataRetriever()){r.setDataSource(this,u);return Long.parseLong(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));}}
    private List<androidx.media3.common.Effect> clipEffects(List<androidx.media3.common.Effect> base,long ms,float rate){ArrayList<androidx.media3.common.Effect> result=new ArrayList<>(base);if(transition.getSelectedItemPosition()!=0){final boolean white=transition.getSelectedItemPosition()==2;final long durationUs=(long)(ms*1000/rate),fadeUs=Math.min(400000,durationUs/2);if(fadeUs>0)result.add(new androidx.media3.effect.RgbMatrix(){@Override public float[] getMatrix(long us,boolean hdr){float[] m=new float[16];android.opengl.Matrix.setIdentityM(m,0);float gain=Math.max(0,Math.min(1,Math.min(us/(float)fadeUs,(durationUs-us)/(float)fadeUs)));m[0]=m[5]=m[10]=gain;if(white)m[12]=m[13]=m[14]=1-gain;return m;}});}return result;}
    private void addLayer(String content,String begin,String finish,String color,String px){LinearLayout row=new LinearLayout(this);row.setOrientation(1);EditText[] fields=new EditText[10];String[] hints={t("Text","النص"),t("Start seconds","ثانية البداية"),t("End seconds","ثانية النهاية"),t("Color hex","لون HEX"),t("Font size","حجم الخط"),t("Horizontal position -1 to 1","الموضع الأفقي -1 إلى 1"),t("Vertical position -1 to 1","الموضع العمودي -1 إلى 1"),t("Opacity 0 to 100","الشفافية 0 إلى 100"),t("Rotation degrees","الدوران بالدرجات"),t("Font family","نوع الخط")};String[] values={content,begin,finish,color,px,"0","0","100","0","sans-serif"};for(int i=0;i<10;i++){fields[i]=new EditText(this);fields[i].setHint(hints[i]);fields[i].setText(values[i]);row.addView(fields[i]);}row.addView(button(t("Delete layer","حذف الطبقة"),()->{textLayers.remove(fields);layersPanel.removeView(row);}));textLayers.add(fields);layersPanel.addView(row);}
    private void updateTimeline(){StringBuilder b=new StringBuilder(t("Timeline","الخط الزمني"));for(int i=0;i<clips.size();i++)b.append("\n").append(i+1).append(". ").append(stills.contains(clips.get(i))?t("Still image · 3 s","صورة ثابتة · 3 ث"):t("Video clip","مقطع فيديو"));timeline.setText(b.toString());timelineButtons.removeAllViews();for(int i=1;i<clips.size();i++){final int index=i;LinearLayout r=new LinearLayout(this);ImageView thumb=new ImageView(this);thumb.setScaleType(ImageView.ScaleType.CENTER_CROP);r.addView(thumb,new LinearLayout.LayoutParams(dp(72),dp(48)));Uri clip=clips.get(i);boolean image=stills.contains(clip);thumbnails.execute(()->{try{android.graphics.Bitmap bm;if(image){bm=getContentResolver().loadThumbnail(clip,new android.util.Size(144,96),null);}else{try(MediaMetadataRetriever retriever=new MediaMetadataRetriever()){retriever.setDataSource(this,clip);bm=retriever.getScaledFrameAtTime(0,MediaMetadataRetriever.OPTION_CLOSEST_SYNC,144,96);}}if(bm!=null)runOnUiThread(()->{if(!isDestroyed())thumb.setImageBitmap(bm);});}catch(Exception ignored){}});TextView handle=label("☰ "+(i+1));r.addView(handle);handle.setOnLongClickListener(v->{if(transformer!=null)return false;v.startDragAndDrop(ClipData.newPlainText("clip",String.valueOf(index)),new View.DragShadowBuilder(v),index,0);return true;});r.setOnDragListener((v,event)->{if(event.getAction()==DragEvent.ACTION_DRAG_STARTED)return event.getLocalState() instanceof Integer;if(event.getAction()==DragEvent.ACTION_DROP&&transformer==null){int from=(Integer)event.getLocalState();if(from>0&&from<clips.size()&&index<clips.size()){Uri moved=clips.remove(from);clips.add(index,moved);updateTimeline();}return true;}return true;});r.addView(button("↑",()->{if(transformer==null&&index>1){Collections.swap(clips,index,index-1);updateTimeline();}}));r.addView(button("↓",()->{if(transformer==null&&index+1<clips.size()){Collections.swap(clips,index,index+1);updateTimeline();}}));r.addView(button(t("Delete","حذف"),()->{if(transformer==null){clips.remove(index);updateTimeline();}}));timelineButtons.addView(r);}}
    private void saveDraft(){if(source==null||transformer!=null)return;try{org.json.JSONArray list=new org.json.JSONArray();for(Uri u:clips)list.put(u.toString());org.json.JSONObject j=new org.json.JSONObject();j.put("clips",list);org.json.JSONArray layers=new org.json.JSONArray();for(EditText[] fields:textLayers){org.json.JSONArray layer=new org.json.JSONArray();for(EditText field:fields)layer.put(field.getText().toString());layers.put(layer);}j.put("layers",layers);j.put("frameStyle",frameStyle.getSelectedItemPosition());j.put("fps",fps.getSelectedItemPosition());j.put("transition",transition.getSelectedItemPosition());j.put("backdrop",backdropUri==null?"":backdropUri.toString());org.json.JSONArray images=new org.json.JSONArray();for(Uri u:stills)images.put(u.toString());j.put("stills",images);j.put("extra",extraCaption.getText().toString());j.put("font",font.getSelectedItemPosition());j.put("speed",speed.getSelectedItemPosition());j.put("volume",volume.getProgress());j.put("start",start.getText());j.put("end",end.getText());j.put("caption",caption.getText());j.put("cs",captionStart.getText());j.put("ce",captionEnd.getText());j.put("size",size.getSelectedItemPosition());j.put("quality",quality.getSelectedItemPosition());j.put("mute",mute.isChecked());j.put("crop",crop.isChecked());j.put("frame",frame.isChecked());j.put("zoom",zoom.getProgress());j.put("panX",panX.getProgress());j.put("panY",panY.getProgress());j.put("b",brightness.getProgress());j.put("c",contrast.getProgress());j.put("s",saturation.getProgress());getSharedPreferences("videoDraft",0).edit().putString("draft",j.toString()).apply();status.setText(t("Draft saved","تم حفظ المسودة"));}catch(Exception e){fail(e.getMessage());}}
    private void restoreDraft(){if(transformer!=null)return;try{org.json.JSONObject j=new org.json.JSONObject(getSharedPreferences("videoDraft",0).getString("draft",""));org.json.JSONArray list=j.getJSONArray("clips");ArrayList<Uri> restored=new ArrayList<>();long firstDuration=0;for(int i=0;i<list.length();i++){Uri u=Uri.parse(list.getString(i));if(i==0){try(MediaMetadataRetriever r=new MediaMetadataRetriever()){r.setDataSource(this,u);firstDuration=Long.parseLong(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));}}else{try(InputStream in=getContentResolver().openInputStream(u)){if(in==null)throw new IOException();}}restored.add(u);}if(restored.isEmpty())throw new IOException();clips.clear();clips.addAll(restored);stills.clear();org.json.JSONArray images=j.optJSONArray("stills");if(images!=null)for(int k=0;k<images.length();k++)stills.add(Uri.parse(images.getString(k)));extraCaption.setText(j.optString("extra"));textLayers.clear();layersPanel.removeAllViews();org.json.JSONArray layers=j.optJSONArray("layers");if(layers!=null)for(int k=0;k<layers.length();k++){org.json.JSONArray layer=layers.getJSONArray(k);addLayer(layer.getString(0),layer.getString(1),layer.getString(2),layer.getString(3),layer.getString(4));EditText[] fields=textLayers.get(textLayers.size()-1);for(int q=5;q<Math.min(fields.length,layer.length());q++)fields[q].setText(layer.getString(q));}frameStyle.setSelection(j.optInt("frameStyle"));fps.setSelection(j.optInt("fps",1));transition.setSelection(j.optInt("transition"));String bg=j.optString("backdrop");backdropUri=bg.isEmpty()?null:Uri.parse(bg);font.setSelection(j.optInt("font"));speed.setSelection(j.optInt("speed"));volume.setProgress(j.optInt("volume",100));source=clips.get(0);duration=firstDuration;start.setText(j.getString("start"));end.setText(j.getString("end"));caption.setText(j.getString("caption"));captionStart.setText(j.getString("cs"));captionEnd.setText(j.getString("ce"));size.setSelection(j.getInt("size"));quality.setSelection(j.getInt("quality"));mute.setChecked(j.getBoolean("mute"));crop.setChecked(j.getBoolean("crop"));frame.setChecked(j.getBoolean("frame"));zoom.setProgress(j.optInt("zoom",100));panX.setProgress(j.optInt("panX",100));panY.setProgress(j.optInt("panY",100));brightness.setProgress(j.getInt("b"));contrast.setProgress(j.getInt("c"));saturation.setProgress(j.getInt("s"));preview.setVideoURI(source);updateTimeline();export.setEnabled(true);}catch(Exception e){status.setText(t("Draft unavailable; select source videos again","المسودة غير متاحة؛ اختر الفيديوهات مجدداً"));}}
    private void thumbnail(){if(source==null||transformer!=null)return;Uri dest=null;android.graphics.Bitmap bitmap=null;try(MediaMetadataRetriever r=new MediaMetadataRetriever()){if(previewFile!=null&&previewFile.exists())r.setDataSource(previewFile.getAbsolutePath());else r.setDataSource(this,source);bitmap=r.getFrameAtTime(preview.getCurrentPosition()*1000L,MediaMetadataRetriever.OPTION_CLOSEST_SYNC);if(bitmap==null)throw new IOException();ContentValues v=new ContentValues();v.put(MediaStore.Images.Media.DISPLAY_NAME,"StoreFit-thumbnail-"+System.currentTimeMillis()+".jpg");v.put(MediaStore.Images.Media.MIME_TYPE,"image/jpeg");v.put(MediaStore.Images.Media.RELATIVE_PATH,Environment.DIRECTORY_PICTURES+"/GPC StoreFit");v.put(MediaStore.Images.Media.IS_PENDING,1);dest=getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,v);if(dest==null)throw new IOException();try(OutputStream out=getContentResolver().openOutputStream(dest)){if(out==null||!bitmap.compress(android.graphics.Bitmap.CompressFormat.JPEG,92,out))throw new IOException();}v.clear();v.put(MediaStore.Images.Media.IS_PENDING,0);getContentResolver().update(dest,v,null,null);status.setText(t("Thumbnail saved; open in image studio","تم حفظ الصورة المصغرة؛ افتحها في استوديو الصور"));}catch(Exception e){if(dest!=null)getContentResolver().delete(dest,null,null);status.setText(t("Thumbnail failed","تعذر حفظ الصورة المصغرة"));}finally{if(bitmap!=null)bitmap.recycle();}}
    private void fail(String msg){cancelExport();status.setText(t("Export failed: ","فشل التصدير: ")+msg);}
    private void cancelExport(){handler.removeCallbacks(progress);if(transformer!=null){transformer.cancel();transformer=null;}if(output!=null){output.delete();output=null;}export.setEnabled(source!=null);cancel.setEnabled(false);status.setText(t("Export stopped","تم إيقاف التصدير"));}
    @Override protected void onDestroy(){cancelExport();preview.stopPlayback();handler.removeCallbacks(playhead);thumbnails.shutdownNow();if(previewFile!=null)previewFile.delete();super.onDestroy();}
}

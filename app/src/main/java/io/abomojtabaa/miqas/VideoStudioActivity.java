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
        preview=new VideoView(this);root.addView(preview,new LinearLayout.LayoutParams(-1,0,1));MediaController mc=new MediaController(this);mc.setAnchorView(preview);preview.setMediaController(mc);
        ScrollView scroll=new ScrollView(this);controls=new LinearLayout(this);controls.setOrientation(1);scroll.addView(controls);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
        controls.addView(button(t("Choose video","اختيار فيديو"),this::pick));
        status=label(t("Select a video from your gallery","اختر فيديو من المعرض"));controls.addView(status);
        controls.addView(label(t("Export template (recommended YouTube sizes)","قالب التصدير (مقاسات يوتيوب المقترحة)")));
        size=new Spinner(this);size.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"1920 × 1080 · 16:9","1080 × 1920 · 9:16","1080 × 1080 · 1:1","1280 × 720 · 16:9"}));controls.addView(size);
        start=number(t("Start in seconds","البداية بالثواني"));end=number(t("End in seconds","النهاية بالثواني"));start.setText("0");
        mute=new CheckBox(this);mute.setText(t("Mute audio","كتم الصوت"));mute.setTextColor(dark?Color.WHITE:Color.BLACK);controls.addView(mute);
        crop=new CheckBox(this);crop.setText(t("Crop to fill","قص لملء الإطار"));crop.setTextColor(dark?Color.WHITE:Color.BLACK);controls.addView(crop);
        brightness=slider(t("Brightness","السطوع"));contrast=slider(t("Contrast","التباين"));saturation=slider(t("Saturation","التشبع"));
        export=button(t("Export MP4","تصدير MP4"),this::render);export.setEnabled(false);controls.addView(export);
        cancel=button(t("Cancel export","إلغاء التصدير"),this::cancelExport);cancel.setEnabled(false);controls.addView(cancel);
        setContentView(root);immersive();
    }
    private void immersive(){if(Build.VERSION.SDK_INT>=30){WindowInsetsController c=getWindow().getInsetsController();if(c!=null){c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}}else getWindow().getDecorView().setSystemUiVisibility(5894);}
    @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
    private void pick(){if(transformer!=null)return;Intent i=new Intent("android.provider.action.PICK_IMAGES").setType("video/*");try{startActivityForResult(i,71);}catch(ActivityNotFoundException e){startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("video/*").addCategory(Intent.CATEGORY_OPENABLE),71);}}
    @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);if(req!=71||result!=RESULT_OK||data==null||data.getData()==null)return;Uri u=data.getData();try(MediaMetadataRetriever r=new MediaMetadataRetriever()){r.setDataSource(this,u);duration=Long.parseLong(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));if(duration<=0)throw new IOException();source=u;start.setText("0");end.setText(String.valueOf(duration/1000.0));status.setText(t("Duration: ","المدة: ")+duration/1000.0+" s");preview.setVideoURI(u);preview.setOnPreparedListener(p->preview.seekTo(1));export.setEnabled(true);}catch(Exception e){source=null;export.setEnabled(false);status.setText(t("Unable to open video","تعذر فتح الفيديو"));}}
    private void render(){if(source==null||transformer!=null)return;try{
        long from=Math.round(Double.parseDouble(start.getText().toString())*1000),to=Math.round(Double.parseDouble(end.getText().toString())*1000);if(from<0||to<=from||to>duration)throw new IllegalArgumentException(t("Invalid trim range","نطاق القص غير صالح"));
        int[][] sizes={{1920,1080},{1080,1920},{1080,1080},{1280,720}};int[] d=sizes[size.getSelectedItemPosition()];
        MediaItem item=new MediaItem.Builder().setUri(source).setClippingConfiguration(new MediaItem.ClippingConfiguration.Builder().setStartPositionMs(from).setEndPositionMs(to).build()).build();
        java.util.List<androidx.media3.common.Effect> effects=new ArrayList<>();
        effects.add(Presentation.createForWidthAndHeight(d[0],d[1],crop.isChecked()?Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP:Presentation.LAYOUT_SCALE_TO_FIT));
        float gain=1f+(brightness.getProgress()-100)/100f;
        effects.add(new RgbAdjustment.Builder().setRedScale(gain).setGreenScale(gain).setBlueScale(gain).build());
        effects.add(new Contrast((contrast.getProgress()-100)/100f));
        effects.add(new HslAdjustment.Builder().adjustSaturation(saturation.getProgress()-100).build());
        EditedMediaItem edited=new EditedMediaItem.Builder(item).setRemoveAudio(mute.isChecked()).setEffects(new Effects(Collections.emptyList(),effects)).build();
        output=new File(getCacheDir(),"video-"+System.currentTimeMillis()+".mp4");
        transformer=new Transformer.Builder(this).setVideoMimeType(MimeTypes.VIDEO_H264).setAudioMimeType(MimeTypes.AUDIO_AAC).addListener(new Transformer.Listener(){
            @Override public void onCompleted(Composition c,ExportResult r){transformer=null;handler.removeCallbacks(progress);publish();}
            @Override public void onError(Composition c,ExportResult r,ExportException e){fail(e.getMessage());}
        }).build();
        preview.pause();export.setEnabled(false);cancel.setEnabled(true);transformer.start(edited,output.getAbsolutePath());handler.post(progress);
    }catch(Exception e){fail(e.getMessage());}}
    private final Runnable progress=new Runnable(){public void run(){if(transformer==null)return;ProgressHolder p=new ProgressHolder();int state=transformer.getProgress(p);status.setText(t("Exporting… ","جارٍ التصدير… ")+(state==Transformer.PROGRESS_STATE_AVAILABLE?p.progress+"%":""));handler.postDelayed(this,500);}};
    private void publish(){final File f=output;output=null;status.setText(t("Saving…","جارٍ الحفظ…"));cancel.setEnabled(false);new Thread(()->{Uri uri=null;try{ContentValues v=new ContentValues();v.put(MediaStore.Video.Media.DISPLAY_NAME,"StoreFit-"+System.currentTimeMillis()+".mp4");v.put(MediaStore.Video.Media.MIME_TYPE,"video/mp4");v.put(MediaStore.Video.Media.RELATIVE_PATH,Environment.DIRECTORY_MOVIES+"/GPC StoreFit");v.put(MediaStore.Video.Media.IS_PENDING,1);uri=getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI,v);if(uri==null)throw new IOException();try(InputStream in=new FileInputStream(f);OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException();byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}v.clear();v.put(MediaStore.Video.Media.IS_PENDING,0);getContentResolver().update(uri,v,null,null);runOnUiThread(()->{status.setText(t("Saved in Movies/GPC StoreFit","تم الحفظ في مجلد الفيديوهات GPC StoreFit"));export.setEnabled(source!=null);});}catch(Exception e){if(uri!=null)getContentResolver().delete(uri,null,null);runOnUiThread(()->fail(e.getMessage()));}finally{if(f!=null)f.delete();}}).start();}
    private void fail(String msg){cancelExport();status.setText(t("Export failed: ","فشل التصدير: ")+msg);}
    private void cancelExport(){handler.removeCallbacks(progress);if(transformer!=null){transformer.cancel();transformer=null;}if(output!=null){output.delete();output=null;}export.setEnabled(source!=null);cancel.setEnabled(false);status.setText(t("Export stopped","تم إيقاف التصدير"));}
    @Override protected void onDestroy(){cancelExport();preview.stopPlayback();super.onDestroy();}
}

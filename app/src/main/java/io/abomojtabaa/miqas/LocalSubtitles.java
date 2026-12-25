package io.abomojtabaa.miqas;
import android.app.Activity;
import android.content.Intent;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.speech.*;
import java.io.*;
import java.nio.*;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class LocalSubtitles {
    interface Listener {void progress(String s);void complete(String text,String srt,boolean partial);void failed(String message);}
    private final Activity activity;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private SpeechRecognizer recognizer;
    private ParcelFileDescriptor audio;
    private File raw;
    private volatile boolean closed;
    private boolean done;
    private final ArrayList<String> segments=new ArrayList<>();
    private final TreeMap<Long,String> words=new TreeMap<>();
    LocalSubtitles(Activity a){activity=a;}
    void start(Uri uri,String lang,Listener l){
        if(Build.VERSION.SDK_INT<33||!SpeechRecognizer.isOnDeviceRecognitionAvailable(activity)){l.failed("On-device file recognition requires a supported Android 13+ speech engine.");return;}
        worker.execute(()->{File f=null;try{f=File.createTempFile("subtitle_",".pcm",activity.getCacheDir());decode(uri,f);if(closed){f.delete();return;}File ready=f;activity.runOnUiThread(()->{if(closed||activity.isDestroyed()){ready.delete();return;}raw=ready;listen(lang,l);});}catch(Exception e){if(f!=null)f.delete();activity.runOnUiThread(()->{if(!closed)l.failed(String.valueOf(e.getMessage()));});}});
    }
    private void decode(Uri uri,File f)throws Exception{
        MediaExtractor ex=new MediaExtractor();MediaCodec codec=null;boolean started=false;try{
            ex.setDataSource(activity,uri,null);MediaFormat fmt=null;for(int i=0;i<ex.getTrackCount();i++){MediaFormat candidate=ex.getTrackFormat(i);String mime=candidate.getString(MediaFormat.KEY_MIME);if(mime!=null&&mime.startsWith("audio/")){fmt=candidate;ex.selectTrack(i);break;}}if(fmt==null)throw new IOException("No audio track");
            codec=MediaCodec.createDecoderByType(fmt.getString(MediaFormat.KEY_MIME));fmt.setInteger(MediaFormat.KEY_PCM_ENCODING,AudioFormat.ENCODING_PCM_16BIT);codec.configure(fmt,null,null,0);codec.start();started=true;int rate=fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE),channels=fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT),encoding=AudioFormat.ENCODING_PCM_16BIT;long phase=0;boolean inputDone=false,outputDone=false;MediaCodec.BufferInfo info=new MediaCodec.BufferInfo();long written=0,lastProgress=SystemClock.elapsedRealtime();
            try(BufferedOutputStream out=new BufferedOutputStream(new FileOutputStream(f))){while(!outputDone&&!closed){if(SystemClock.elapsedRealtime()-lastProgress>30000)throw new IOException("Audio decoder timed out");if(!inputDone){int idx=codec.dequeueInputBuffer(10000);if(idx>=0){ByteBuffer b=codec.getInputBuffer(idx);if(b==null)throw new IOException("No decoder input");b.clear();int n=ex.readSampleData(b,0);if(n<0){codec.queueInputBuffer(idx,0,0,0,MediaCodec.BUFFER_FLAG_END_OF_STREAM);inputDone=true;}else{codec.queueInputBuffer(idx,0,n,ex.getSampleTime(),0);ex.advance();}}}
                int idx=codec.dequeueOutputBuffer(info,10000);if(idx==MediaCodec.INFO_OUTPUT_FORMAT_CHANGED){MediaFormat outFmt=codec.getOutputFormat();rate=outFmt.getInteger(MediaFormat.KEY_SAMPLE_RATE);channels=outFmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT);encoding=outFmt.containsKey(MediaFormat.KEY_PCM_ENCODING)?outFmt.getInteger(MediaFormat.KEY_PCM_ENCODING):AudioFormat.ENCODING_PCM_16BIT;lastProgress=SystemClock.elapsedRealtime();}
                else if(idx>=0){lastProgress=SystemClock.elapsedRealtime();ByteBuffer b=codec.getOutputBuffer(idx);if(b!=null&&info.size>0){b.position(info.offset);b.limit(info.offset+info.size);b.order(ByteOrder.LITTLE_ENDIAN);int bytes=encoding==AudioFormat.ENCODING_PCM_FLOAT?4:2;if(rate<1||channels<1||channels>32||(encoding!=AudioFormat.ENCODING_PCM_FLOAT&&encoding!=AudioFormat.ENCODING_PCM_16BIT))throw new IOException("Unsupported PCM format");while(b.remaining()>=channels*bytes){double sum=0;for(int c=0;c<channels;c++)sum+=bytes==4?Math.max(-1,Math.min(1,b.getFloat()))*32767:b.getShort();int value=(int)Math.max(-32768,Math.min(32767,sum/channels));phase+=16000;while(phase>=rate){out.write(value&255);out.write((value>>>8)&255);written+=2;phase-=rate;}}if(written>115200000)throw new IOException("Audio exceeds one hour; trim it first.");}outputDone=(info.flags&MediaCodec.BUFFER_FLAG_END_OF_STREAM)!=0;codec.releaseOutputBuffer(idx,false);}}
            }if(closed)throw new IOException("Cancelled");if(written==0)throw new IOException("No decoded audio");
        }finally{if(codec!=null){if(started)try{codec.stop();}catch(Exception ignored){}codec.release();}ex.release();}
    }
    private void listen(String lang,Listener l){if(closed)return;try{
        recognizer=SpeechRecognizer.createOnDeviceSpeechRecognizer(activity);audio=ParcelFileDescriptor.open(raw,ParcelFileDescriptor.MODE_READ_ONLY);
        recognizer.setRecognitionListener(new RecognitionListener(){
            public void onReadyForSpeech(Bundle b){l.progress("Recognizing local audio…");}
            public void onBeginningOfSpeech(){}public void onRmsChanged(float r){}public void onBufferReceived(byte[] b){}public void onEndOfSpeech(){}
            public void onError(int e){if(!closed&&!done){if(!segments.isEmpty()||!words.isEmpty())finish(l,true);else{done=true;release();l.failed("On-device file recognition unavailable or failed: "+e);}}}
            public void onResults(Bundle b){collect(b);finish(l,false);}
            public void onSegmentResults(Bundle b){collect(b);}
            public void onEndOfSegmentedSession(){finish(l,false);}
            public void onPartialResults(Bundle b){}public void onEvent(int e,Bundle b){}
        });
        Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE,lang).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE,audio).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT,1).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING,AudioFormat.ENCODING_PCM_16BIT).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE,16000).putExtra(RecognizerIntent.EXTRA_SEGMENTED_SESSION,RecognizerIntent.EXTRA_AUDIO_SOURCE);
        if(Build.VERSION.SDK_INT>=34)i.putExtra(RecognizerIntent.EXTRA_REQUEST_WORD_TIMING,true);
        recognizer.startListening(i);
    }catch(Exception e){done=true;release();l.failed(String.valueOf(e.getMessage()));}}
    private void collect(Bundle b){if(b==null||closed||done)return;ArrayList<String> results=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);if(results!=null&&!results.isEmpty()){String text=results.get(0);if(!text.isEmpty()&&(segments.isEmpty()||!segments.get(segments.size()-1).equals(text)))segments.add(text);}if(Build.VERSION.SDK_INT>=34){ArrayList<RecognitionPart> p=b.getParcelableArrayList(SpeechRecognizer.RECOGNITION_PARTS,RecognitionPart.class);if(p!=null)for(RecognitionPart part:p){long ms=part.getTimestampMillis();String text=part.getFormattedText();if(text==null||text.isEmpty())text=part.getRawText();if(ms>=0&&text!=null&&!text.isEmpty())words.merge(ms,text,(old,next)->old.equals(next)?old:old+" "+next);}}}
    private String timestamp(long ms){return String.format(Locale.US,"%02d:%02d:%02d,%03d",ms/3600000,ms/60000%60,ms/1000%60,ms%1000);}
    private String srt(){if(words.isEmpty())return "";ArrayList<Map.Entry<Long,String>> w=new ArrayList<>(words.entrySet());StringBuilder out=new StringBuilder();int index=1;for(int i=0;i<w.size();){int end=i+1;long first=w.get(i).getKey();while(end<w.size()&&end-i<8&&w.get(end).getKey()-first<3500&&w.get(end).getKey()-w.get(end-1).getKey()<1000)end++;long stop=w.get(end-1).getKey()+650;if(end<w.size())stop=Math.min(stop,w.get(end).getKey());stop=Math.max(first+1,stop);out.append(index++).append('\n').append(timestamp(first)).append(" --> ").append(timestamp(stop)).append('\n');for(int j=i;j<end;j++){if(j>i)out.append(' ');out.append(w.get(j).getValue());}out.append("\n\n");i=end;}return out.toString();}
    private void finish(Listener l,boolean partial){if(done||closed)return;done=true;String text=String.join("\n",segments),sub=srt();release();if(text.isEmpty()&&sub.isEmpty())l.failed("No speech recognized.");else l.complete(text,sub,partial);}
    private void release(){if(recognizer!=null){SpeechRecognizer old=recognizer;recognizer=null;try{old.cancel();old.destroy();}catch(RuntimeException ignored){}}if(audio!=null){try{audio.close();}catch(Exception ignored){}audio=null;}if(raw!=null){raw.delete();raw=null;}}
    void close(){closed=true;release();worker.shutdownNow();}
}

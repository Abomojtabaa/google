package io.abomojtabaa.miqas;
import android.graphics.*;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.segmentation.Segmentation;
import com.google.mlkit.vision.segmentation.Segmenter;
import com.google.mlkit.vision.segmentation.SegmentationMask;
import com.google.mlkit.vision.segmentation.selfie.SelfieSegmenterOptions;
import java.io.ByteArrayOutputStream;
import java.nio.FloatBuffer;
import java.nio.ByteBuffer;
import java.util.concurrent.TimeUnit;
final class PortraitCutout {
    @JavascriptInterface public synchronized String remove(String encoded){
        if(encoded==null||encoded.length()>16000000)return "";
        Bitmap source=null,output=null;Segmenter segmenter=null;
        try{byte[] bytes=Base64.decode(encoded,Base64.NO_WRAP);BitmapFactory.Options options=new BitmapFactory.Options();options.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);if(options.outWidth<1||options.outHeight<1||options.outWidth>2048||options.outHeight>2048)return "";options.inJustDecodeBounds=false;options.inPreferredConfig=Bitmap.Config.ARGB_8888;source=BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);if(source==null)return "";
            segmenter=Segmentation.getClient(new SelfieSegmenterOptions.Builder().setDetectorMode(SelfieSegmenterOptions.SINGLE_IMAGE_MODE).build());
            SegmentationMask mask=Tasks.await(segmenter.process(InputImage.fromBitmap(source,0)),45,TimeUnit.SECONDS);ByteBuffer buffer=mask.getBuffer();buffer.rewind();int w=source.getWidth(),h=source.getHeight(),mw=mask.getWidth(),mh=mask.getHeight();float[] confidence=new float[mw*mh];for(int i=0;i<confidence.length;i++)confidence[i]=buffer.getFloat();int[] pixels=new int[w*h];source.getPixels(pixels,0,w,0,0,w,h);
            for(int y=0;y<h;y++)for(int x=0;x<w;x++){int mi=Math.min(mh-1,y*mh/h)*mw+Math.min(mw-1,x*mw/w),i=y*w+x;float c=Math.max(0,Math.min(1,(confidence[mi]-.12f)/.76f));int alpha=Math.round((pixels[i]>>>24)*c);pixels[i]=(pixels[i]&0xffffff)|(alpha<<24);}
            output=Bitmap.createBitmap(pixels,w,h,Bitmap.Config.ARGB_8888);ByteArrayOutputStream out=new ByteArrayOutputStream();if(!output.compress(Bitmap.CompressFormat.PNG,100,out))return "";return Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
        }catch(Exception | OutOfMemoryError e){return "";}finally{if(segmenter!=null)try{segmenter.close();}catch(RuntimeException ignored){}if(source!=null)source.recycle();if(output!=null)output.recycle();}
    }
}

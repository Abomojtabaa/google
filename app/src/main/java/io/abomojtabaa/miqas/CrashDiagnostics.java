package io.abomojtabaa.miqas;
import android.content.*;
import android.os.Build;
import android.webkit.JavascriptInterface;
import java.util.concurrent.atomic.AtomicBoolean;
public final class CrashDiagnostics {
    private static final AtomicBoolean installed=new AtomicBoolean();
    private final Context context;
    CrashDiagnostics(Context c){context=c.getApplicationContext();}
    static void install(Context context){
        if(!installed.compareAndSet(false,true))return;
        final Context app=context.getApplicationContext();
        final Thread.UncaughtExceptionHandler previous=Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread,error)->{try{
            StringBuilder report=new StringBuilder("Android API ").append(Build.VERSION.SDK_INT).append("\n");
            Throwable cause=error;for(int level=0;cause!=null&&level<4;level++){
                report.append(cause.getClass().getName()).append('\n');
                StackTraceElement[] frames=cause.getStackTrace();for(int i=0;i<Math.min(24,frames.length);i++)report.append("  at ").append(frames[i]).append('\n');
                Throwable next=cause.getCause();if(next==cause)break;cause=next;
            }
            app.getSharedPreferences("diagnostics",0).edit().putString("last",report.toString()).commit();
        }catch(Throwable ignored){}finally{if(previous!=null)previous.uncaughtException(thread,error);else android.os.Process.killProcess(android.os.Process.myPid());}});
    }
    @JavascriptInterface public String last(){return context.getSharedPreferences("diagnostics",0).getString("last","");}
    @JavascriptInterface public void copy(){String report=last();new android.os.Handler(android.os.Looper.getMainLooper()).post(()->{try{ClipboardManager manager=(ClipboardManager)context.getSystemService(Context.CLIPBOARD_SERVICE);if(manager!=null)manager.setPrimaryClip(ClipData.newPlainText("StoreFit crash report",report));}catch(RuntimeException ignored){}});}
}

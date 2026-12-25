package io.abomojtabaa.miqas;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore.Images.Media;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;

/** Runs on WebView's bridge thread. Only URIs returned by our own inserts can be shared. */
public final class Gallery {
    private final Activity activity;
    private final ArrayList<Uri> completed = new ArrayList<>();

    Gallery(Activity activity) { this.activity = activity; }

    @JavascriptInterface public void setPreferences(String language, String theme) {
        activity.getSharedPreferences("appearance", 0).edit()
            .putString("language", language).putBoolean("arabic", "ar".equals(language)).putBoolean("dark", "dark".equals(theme)).apply();
        if (activity instanceof MainActivity) activity.runOnUiThread(() -> ((MainActivity)activity).applyAppearance());
    }
    @JavascriptInterface public void reloadPage() {
        if (activity instanceof MainActivity) activity.runOnUiThread(() -> ((MainActivity)activity).reloadPage());
    }
    static String localized(android.content.Context c,String en,String ar,String fr,String de,String es){android.content.SharedPreferences prefs=c.getSharedPreferences("appearance",0);String lang=prefs.getString("language",prefs.getBoolean("arabic",false)?"ar":"en");switch(lang){case "ar":return ar;case "fr":return fr;case "de":return de;case "es":return es;default:return en;}}
    @JavascriptInterface public void beginBatch() { completed.clear(); }

    @JavascriptInterface public boolean save(String name, String encoded) {
        if (completed.size() >= 8 || name == null || encoded == null ||
                !name.matches("GPC-StoreFit-Image-Resizer_[a-z]+_[0-9]{1,16}_[1-8][.](png|jpg)") ||
                encoded.length() > 10666668) return false;
        ContentResolver resolver = activity.getContentResolver();
        Uri entry = null;
        try {
            byte[] bytes = Base64.decode(encoded, Base64.NO_WRAP);
            String type = name.endsWith(".png") ? "image/png" : "image/jpeg";
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opts);
            if (!type.equals(opts.outMimeType) || opts.outWidth < 320 || opts.outHeight < 320
                    || opts.outWidth > 3840 || opts.outHeight > 3840 || bytes.length > 8000000) return false;
            boolean icon = name.startsWith("GPC-StoreFit-Image-Resizer_icon_");
            if (icon && (opts.outWidth != 512 || opts.outHeight != 512 || bytes.length > 1048576
                    || !"image/png".equals(type))) return false;
            if ("image/png".equals(type) && (bytes.length < 26 || bytes[24] != 8
                    || bytes[25] != (icon ? 6 : 2))) return false;

            ContentValues values = new ContentValues();
            values.put(Media.DISPLAY_NAME, name);
            values.put(Media.MIME_TYPE, type);
            values.put(Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/GPC StoreFit");
            values.put(Media.IS_PENDING, 1);
            entry = resolver.insert(Media.EXTERNAL_CONTENT_URI, values);
            if (entry == null) return false;
            try (OutputStream stream = resolver.openOutputStream(entry, "w")) {
                if (stream == null) throw new IOException();
                stream.write(bytes);
            }
            values.clear();
            values.put(Media.IS_PENDING, 0);
            if (resolver.update(entry, values, null, null) != 1) throw new IOException();
            completed.add(entry);
            return true;
        } catch (IOException | RuntimeException e) {
            if (entry != null) {
                try { resolver.delete(entry, null, null); } catch (RuntimeException ignored) {}
            }
            return false;
        }
    }

    private java.util.zip.ZipOutputStream zip;
    private Uri zipUri;
    @JavascriptInterface public boolean beginZip() {
        cancelZip();
        try {
            ContentValues v=new ContentValues();
            v.put(android.provider.MediaStore.Downloads.DISPLAY_NAME,"GPC-StoreFit-"+System.currentTimeMillis()+".zip");
            v.put(android.provider.MediaStore.Downloads.MIME_TYPE,"application/zip");
            v.put(android.provider.MediaStore.Downloads.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS+"/GPC StoreFit");
            v.put(android.provider.MediaStore.Downloads.IS_PENDING,1);
            zipUri=activity.getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI,v);
            if(zipUri==null)return false;
            OutputStream out=activity.getContentResolver().openOutputStream(zipUri);
            if(out==null){cancelZip();return false;}
            zip=new java.util.zip.ZipOutputStream(out);return true;
        }catch(Exception e){cancelZip();return false;}
    }
    private boolean zipEntryOpen;
    private boolean safeZipName(String name){return name!=null&&name.length()<=240&&name.matches("[A-Za-z0-9_-][A-Za-z0-9._/-]*")&&!java.util.Arrays.stream(name.split("/",-1)).anyMatch(part->part.isEmpty()||part.equals(".")||part.equals(".."));}
    @JavascriptInterface public boolean beginZipEntry(String name){if(zip==null||zipEntryOpen||!safeZipName(name))return false;try{zip.putNextEntry(new java.util.zip.ZipEntry(name));zipEntryOpen=true;return true;}catch(Exception e){cancelZip();return false;}}
    @JavascriptInterface public boolean appendZipChunk(String encoded){if(zip==null||!zipEntryOpen||encoded==null||encoded.length()>1500000)return false;try{zip.write(Base64.decode(encoded,Base64.NO_WRAP));return true;}catch(Exception e){cancelZip();return false;}}
    @JavascriptInterface public boolean endZipEntry(){if(zip==null||!zipEntryOpen)return false;try{zip.closeEntry();zipEntryOpen=false;return true;}catch(Exception e){cancelZip();return false;}}
    @JavascriptInterface public boolean addZip(String name,String encoded){
        if(zip==null||zipEntryOpen||name==null||name.length()>240||!name.matches("[A-Za-z0-9_-][A-Za-z0-9._/-]*")||java.util.Arrays.stream(name.split("/",-1)).anyMatch(part->part.isEmpty()||part.equals(".")||part.equals(".."))||encoded==null||encoded.length()>10666668)return false;
        try{zip.putNextEntry(new java.util.zip.ZipEntry(name));zip.write(Base64.decode(encoded,Base64.NO_WRAP));zip.closeEntry();return true;}catch(Exception e){cancelZip();return false;}
    }
    @JavascriptInterface public boolean finishZip(){
        if(zip==null||zipUri==null||zipEntryOpen)return false;
        try{zip.close();zip=null;ContentValues v=new ContentValues();v.put(android.provider.MediaStore.Downloads.IS_PENDING,0);if(activity.getContentResolver().update(zipUri,v,null,null)!=1)throw new IOException();zipUri=null;return true;}catch(Exception e){cancelZip();return false;}
    }
    @JavascriptInterface public void cancelZip(){
        zipEntryOpen=false;
        if(zip!=null){try{zip.close();}catch(Exception ignored){}zip=null;}
        if(zipUri!=null){try{activity.getContentResolver().delete(zipUri,null,null);}catch(Exception ignored){}zipUri=null;}
    }

    Intent shareIntent() {
        if (completed.isEmpty()) return null;
        boolean multi = completed.size() > 1;
        Intent share = new Intent(multi ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND);
        share.setType("image/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        ClipData data = ClipData.newRawUri("GPC StoreFit:Image Resizer", completed.get(0));
        for (int i = 1; i < completed.size(); i++) data.addItem(new ClipData.Item(completed.get(i)));
        share.setClipData(data);
        if (multi) share.putParcelableArrayListExtra(Intent.EXTRA_STREAM, new ArrayList<>(completed));
        else share.putExtra(Intent.EXTRA_STREAM, completed.get(0));
        return share;
    }

    @JavascriptInterface public void share() {
        Intent share = shareIntent();
        if (share == null) return;
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            try {
                activity.startActivity(Intent.createChooser(share, localized(activity,"Share images","مشاركة الصور","Partager les images","Bilder teilen","Compartir imágenes")));
            } catch (RuntimeException e) {
                Toast.makeText(activity, localized(activity,"Sharing failed. Images remain saved in the gallery.","تعذّرت المشاركة. الصور محفوظة في المعرض.","Échec du partage. Les images restent dans la galerie.","Teilen fehlgeschlagen. Bilder bleiben in der Galerie gespeichert.","No se pudo compartir. Las imágenes siguen guardadas en la galería."), Toast.LENGTH_LONG).show();
            }
        });
    }
}

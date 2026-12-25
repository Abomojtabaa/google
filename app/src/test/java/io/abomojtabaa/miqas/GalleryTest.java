package io.abomojtabaa.miqas;

import android.app.Activity;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore.Images.Media;
import android.util.Base64;
import android.graphics.Bitmap;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowContentResolver;
import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 33, manifest = Config.NONE)
@org.robolectric.annotation.GraphicsMode(org.robolectric.annotation.GraphicsMode.Mode.NATIVE)
public class GalleryTest {
    private final Uri first = ContentUris.withAppendedId(Media.EXTERNAL_CONTENT_URI, 1);
    private Gallery gallery;
    private ShadowContentResolver resolver;

    @Before public void init() {
        Activity host = Robolectric.buildActivity(Activity.class).setup().get();
        gallery = new Gallery(host);
        resolver = shadowOf(host.getContentResolver());
        resolver.setNextDatabaseIdForInserts(0);
    }

    private String image(int size, String format) {
        Bitmap image = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        ByteArrayOutputStream stream = new ByteArrayOutputStream();
        assertTrue(image.compress("png".equals(format) ? Bitmap.CompressFormat.PNG :
                Bitmap.CompressFormat.JPEG, 90, stream));
        image.recycle();
        return Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP);
    }

    @Test public void publishAndShareOnlyCompletedImages() throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        resolver.registerOutputStream(first, output);
        resolver.registerOutputStream(ContentUris.withAppendedId(Media.EXTERNAL_CONTENT_URI, 2), new ByteArrayOutputStream());
        String icon = image(512, "png");
        assertTrue(gallery.save("GPC-StoreFit-Image-Resizer_icon_123_1.png", icon));
        assertArrayEquals(Base64.decode(icon, Base64.DEFAULT), output.toByteArray());
        ContentValues inserted = resolver.getInsertStatements().get(0).getContentValues();
        assertEquals("Pictures/GPC StoreFit", inserted.getAsString(Media.RELATIVE_PATH));
        assertEquals("image/png", inserted.getAsString(Media.MIME_TYPE));
        assertEquals("1", inserted.getAsString(Media.IS_PENDING));
        assertEquals("0", resolver.getUpdateStatements().get(0).getContentValues().getAsString(Media.IS_PENDING));
        assertEquals(Intent.ACTION_SEND, gallery.shareIntent().getAction());
        assertTrue(gallery.save("GPC-StoreFit-Image-Resizer_phone_123_2.jpg", image(600,"jpg")));
        Intent share = gallery.shareIntent();
        assertEquals(Intent.ACTION_SEND_MULTIPLE, share.getAction());
        assertEquals(2, share.getClipData().getItemCount());
        assertEquals(first, share.getClipData().getItemAt(0).getUri());
        assertEquals(Intent.FLAG_GRANT_READ_URI_PERMISSION, share.getFlags());
        gallery.beginBatch();
        assertNull(gallery.shareIntent());
    }

    @Test public void failedWritesAreRemoved() throws Exception {
        resolver.registerOutputStream(first, new OutputStream() {
            @Override public void write(int b) throws IOException { throw new IOException("no space"); }
        });
        assertFalse(gallery.save("GPC-StoreFit-Image-Resizer_phone_123_1.jpg", image(600,"jpg")));
        assertTrue(resolver.getDeletedUris().contains(first));
        assertTrue(resolver.getUpdateStatements().isEmpty());
        assertNull(gallery.shareIntent());
    }

    @Test public void invalidImagesAreNotInserted() throws Exception {
        String transparent = image(512,"png");
        assertFalse(gallery.save("../test.png",transparent));
        assertFalse(gallery.save("GPC-StoreFit-Image-Resizer_phone_123_1.png",transparent));
        assertFalse(gallery.save("GPC-StoreFit-Image-Resizer_icon_123_1.png",image(511,"png")));
        assertFalse(gallery.save("GPC-StoreFit-Image-Resizer_icon_123_1.png",image(512,"jpg")));
        assertFalse(gallery.save("GPC-StoreFit-Image-Resizer_icon_123_1.png","broken"));
        assertTrue(resolver.getInsertStatements().isEmpty());
    }
}

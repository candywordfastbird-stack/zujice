package com.zujice.app;

import android.Manifest;
import android.content.ContentUris;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.exifinterface.media.ExifInterface;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * 扫描手机相册：返回每张照片的编号、文件名、拍摄时间、经纬度。
 * MediaStore 自带经纬度就直接用，没有的再读 EXIF 兜底。
 */
@CapacitorPlugin(
    name = "PhotoLibrary",
    permissions = {
        @Permission(alias = "images", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
        @Permission(alias = "storage", strings = { Manifest.permission.READ_EXTERNAL_STORAGE })
    }
)
public class PhotoLibraryPlugin extends Plugin {

    private String permissionAlias() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ? "images" : "storage";
    }

    @PluginMethod
    public void scan(PluginCall call) {
        String alias = permissionAlias();
        if (getPermissionState(alias) != PermissionState.GRANTED) {
            requestPermissionForAlias(alias, call, "onPermission");
            return;
        }
        doScan(call);
    }

    @PermissionCallback
    private void onPermission(PluginCall call) {
        if (getPermissionState(permissionAlias()) == PermissionState.GRANTED) {
            doScan(call);
        } else {
            call.reject("没有相册权限");
        }
    }

    private void doScan(PluginCall call) {
        new Thread(() -> {
            JSArray list = new JSArray();
            int count = 0;

            String[] cols = {
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DISPLAY_NAME,
                MediaStore.Images.Media.DATE_TAKEN,
                MediaStore.Images.Media.DATE_ADDED,
                MediaStore.Images.Media.LATITUDE,
                MediaStore.Images.Media.LONGITUDE
            };

            Uri collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;

            try (Cursor c = getContext().getContentResolver().query(
                    collection, cols, null, null,
                    MediaStore.Images.Media.DATE_TAKEN + " DESC")) {

                if (c != null) {
                    int iId = c.getColumnIndexOrThrow(MediaStore.Images.Media._ID);
                    int iName = c.getColumnIndexOrThrow(MediaStore.Images.Media.DISPLAY_NAME);
                    int iTaken = c.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_TAKEN);
                    int iAdded = c.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_ADDED);
                    int iLat = c.getColumnIndexOrThrow(MediaStore.Images.Media.LATITUDE);
                    int iLng = c.getColumnIndexOrThrow(MediaStore.Images.Media.LONGITUDE);

                    while (c.moveToNext()) {
                        long id = c.getLong(iId);
                        Uri uri = ContentUris.withAppendedId(collection, id);

                        Double lat = c.isNull(iLat) ? null : c.getDouble(iLat);
                        Double lng = c.isNull(iLng) ? null : c.getDouble(iLng);

                        if (lat == null || lng == null || (lat == 0 && lng == 0)) {
                            try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                                if (in != null) {
                                    ExifInterface exif = new ExifInterface(in);
                                    double[] gps = exif.getLatLong();
                                    if (gps != null) {
                                        lat = gps[0];
                                        lng = gps[1];
                                    }
                                }
                            } catch (Exception ignored) {
                            }
                        }

                        JSObject o = new JSObject();
                        o.put("id", id);
                        o.put("name", c.getString(iName));
                        long taken = c.isNull(iTaken) ? c.getLong(iAdded) * 1000L : c.getLong(iTaken);
                        o.put("takenAt", taken);
                        if (lat != null && lng != null && (lat != 0 || lng != 0)) {
                            o.put("lat", lat);
                            o.put("lng", lng);
                        }
                        list.put(o);
                        count++;
                    }
                }
            } catch (Exception e) {
                call.reject("扫描失败: " + e.getMessage());
                return;
            }

            JSObject ret = new JSObject();
            ret.put("count", count);
            ret.put("photos", list);
            call.resolve(ret);
        }).start();
    }

    @PluginMethod
    public void thumbnail(PluginCall call) {
        Long id = call.getLong("id");
        Integer size = call.getInt("size", 256);
        if (id == null) {
            call.reject("缺少照片编号");
            return;
        }
        final int target = size == null ? 256 : size;

        new Thread(() -> {
            try {
                Uri uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id);

                BitmapFactory.Options opts = new BitmapFactory.Options();
                opts.inJustDecodeBounds = true;
                try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                    BitmapFactory.decodeStream(in, null, opts);
                }

                int sample = 1;
                int maxSide = Math.max(opts.outWidth, opts.outHeight);
                while (maxSide / sample > target * 2) {
                    sample *= 2;
                }
                opts.inJustDecodeBounds = false;
                opts.inSampleSize = sample;

                Bitmap bmp;
                try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                    bmp = BitmapFactory.decodeStream(in, null, opts);
                }
                if (bmp == null) {
                    call.reject("照片解码失败");
                    return;
                }

                int w = bmp.getWidth();
                int h = bmp.getHeight();
                int side = Math.max(w, h);
                if (side > target) {
                    float ratio = (float) target / side;
                    Bitmap scaled = Bitmap.createScaledBitmap(
                            bmp, Math.round(w * ratio), Math.round(h * ratio), true);
                    if (scaled != bmp) {
                        bmp.recycle();
                    }
                    bmp = scaled;
                }

                ByteArrayOutputStream out = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.JPEG, 82, out);
                bmp.recycle();
                String b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);

                JSObject ret = new JSObject();
                ret.put("dataUrl", "data:image/jpeg;base64," + b64);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("缩略图失败: " + e.getMessage());
            }
        }).start();
    }
}

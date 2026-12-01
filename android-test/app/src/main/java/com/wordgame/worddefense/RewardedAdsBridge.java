package com.wordgame.worddefense;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import androidx.annotation.NonNull;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewarded.ServerSideVerificationOptions;
import org.json.JSONObject;

/** Loads only after an explicit ad request. Lottery grants require the separate signed SSV callback. */
final class RewardedAdsBridge {
    private final Activity activity;
    private final WebView web;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean started, earned;
    private String pending;
    private RewardedAd current;
    private Runnable timeout;

    RewardedAdsBridge(Activity activity, WebView web) { this.activity=activity; this.web=web; }
    void start() { if(!started) { started=true; MobileAds.initialize(activity, status -> {}); } }

    void show(String id, String unit, String verification) {
        if(pending!=null) { callback(id,false,"busy"); return; }
        if(unit==null || !unit.matches("ca-app-pub-[0-9]+/[0-9]+")) { callback(id,false,"no-unit"); return; }
        start(); pending=id; earned=false;
        timeout=()->finish("timeout");handler.postDelayed(timeout,180000);
        RewardedAd.load(activity,unit,new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
            @Override public void onAdFailedToLoad(@NonNull LoadAdError error) { if(id.equals(pending))finish("load-failed"); }
            @Override public void onAdLoaded(@NonNull RewardedAd ad) {
                if(!id.equals(pending))return;
                if(activity.isFinishing()||activity.isDestroyed()){finish("no-view");return;}
                current=ad;
                try {
                    JSONObject fields=new JSONObject(verification);
                    String uid=fields.optString("userId"),nonce=fields.optString("customData");
                    if(!uid.isEmpty()&&uid.length()<=128&&!nonce.isEmpty()&&nonce.length()<=128) {
                        ad.setServerSideVerificationOptions(new ServerSideVerificationOptions.Builder().setUserId(uid).setCustomData(nonce).build());
                    }
                }catch(Exception ignored){}
                ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                    @Override public void onAdDismissedFullScreenContent(){if(id.equals(pending))finish(earned?null:"dismissed");}
                    @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError error){if(id.equals(pending))finish("show-failed");}
                });
                ad.show(activity,reward->{if(id.equals(pending))earned=true;});
            }
        });
    }
    private void finish(String error) {
        if(pending==null)return;
        String id=pending;pending=null;current=null;
        if(timeout!=null)handler.removeCallbacks(timeout);
        callback(id,error==null&&earned,error);
    }
    private void callback(String id,boolean rewarded,String error) {
        String js="window.__wdAdCb&&window.__wdAdCb("+JSONObject.quote(id)+","+rewarded+","+(error==null?"null":JSONObject.quote(error))+");";
        web.post(()->web.evaluateJavascript(js,null));
    }
}

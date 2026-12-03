package com.solstone.baustelle;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.media.RingtoneManager;
import android.net.Uri;
import android.media.AudioAttributes;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

public class SolstoneMessagingService extends FirebaseMessagingService {
    static final String OLD_CHAT="solstone_messages_v1", CHAT="solstone_messages_v2", CALL="solstone_calls_v1";
    static Uri solstoneTone(Context c) { return Uri.parse("android.resource://"+c.getPackageName()+"/raw/solstone_notification"); }
    static void channels(Context c) {
        if(Build.VERSION.SDK_INT>=26) {
            NotificationManager m=c.getSystemService(NotificationManager.class);
            if(m==null)return;
            for(String id:new String[]{CHAT,CALL}){
                NotificationChannel channel=new NotificationChannel(id,id.equals(CALL)?"Solstone Anrufe":"Solstone Nachrichten",NotificationManager.IMPORTANCE_HIGH);
                channel.enableVibration(true);
                NotificationChannel previous=id.equals(CHAT)?m.getNotificationChannel(OLD_CHAT):null;
                if(previous!=null){
                    channel.setImportance(previous.getImportance());
                    channel.enableVibration(previous.shouldVibrate());
                }
                channel.setSound(id.equals(CHAT)
                        ? (previous!=null && previous.getSound()==null ? null : solstoneTone(c))
                        : RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                    new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
                channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PRIVATE);
                m.createNotificationChannel(channel);
            }
        }
    }
    @Override public void onMessageReceived(RemoteMessage message) {
        Map<String,String> data=message.getData();
        String kind=data.get("kind"), binding=data.get("binding");
        if(!"chat".equals(kind) && !"call".equals(kind))return;
        long now=System.currentTimeMillis(), expires;
        try {expires=Long.parseLong(data.get("expires"));} catch(Exception e){return;}
        if(expires<=now || expires>now+180000)return;
        android.content.SharedPreferences prefs=SolstonePushPlugin.prefs(this);
        if(binding==null || !binding.equals(prefs.getString("binding","")) || prefs.getLong("expires",0)<=now)return;
        // Existing authorized web alerts handle foreground chat; don't ring twice.
        if(MainActivity.foreground && "chat".equals(kind))return;
        if(!NotificationManagerCompat.from(this).areNotificationsEnabled())return;
        channels(this);
        boolean call="call".equals(kind);
        boolean info="arbeitsinfo".equals(data.get("category"));
        Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder n=new NotificationCompat.Builder(this,call?CALL:CHAT)
            .setSmallIcon(R.drawable.ic_solstone_notification)
            .setContentTitle("Solstone Baustelle")
            .setContentText(call?"Eingehender Anruf / Dolazni poziv":info?"Neue Arbeitsinfo / Nova radna informacija":"Neue Nachricht / Nova poruka")
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(call?NotificationCompat.DEFAULT_ALL:NotificationCompat.DEFAULT_VIBRATE | NotificationCompat.DEFAULT_LIGHTS)
            .setSound(call?RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION):solstoneTone(this))
            .setContentIntent(tap).setAutoCancel(true);
        if(call)n.setTimeoutAfter(Math.max(1,expires-now));
        try { NotificationManagerCompat.from(this).notify(call?7102:7101,n.build()); }
        catch(SecurityException ignored){}
    }
    @Override public void onNewToken(String token) {
        // Refresh binding and server registration on next authenticated foreground sync.
        android.content.SharedPreferences prefs=SolstonePushPlugin.prefs(this);
        if(!token.equals(prefs.getString("registeredToken",""))) prefs.edit().clear().apply();
    }
}

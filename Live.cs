using System;
using System.IO;
using System.Linq;
using System.IO.MemoryMappedFiles;
using System.Threading;
using StardewModdingAPI;
using StardewModdingAPI.Utilities;
using StardewValley;

public partial class ModEntry
{
    MemoryMappedFile live;
    EventWaitHandle requested,updated;
    bool liveDirty;
    long nextRead;
    int lastMoney,lastClock;
    sealed class Notices {public bool morning,late;}
    readonly PerScreen<Notices> notices=new(()=>new());
    void StartLive(IModHelper helper){
        void Changed(){if(showing)liveDirty=true;}
        helper.Events.Player.InventoryChanged+=(_,_)=>Changed();
        helper.Events.World.ChestInventoryChanged+=(_,_)=>Changed();
        helper.Events.World.BuildingListChanged+=(_,_)=>Changed();
        helper.Events.World.ObjectListChanged+=(_,_)=>Changed();
        helper.Events.World.TerrainFeatureListChanged+=(_,_)=>Changed();
        helper.Events.GameLoop.DayStarted+=(_,_)=>{notices.Value=new Notices{morning=true};Changed();};
        helper.Events.GameLoop.OneSecondUpdateTicked+=(_,_)=>{
            if(!Context.IsWorldReady||!Context.IsPlayerFree||showing||!diaries.Value.Ready)return;
            var n=notices.Value;var d=diaries.Value;
            if(n.morning){
                n.morning=false;
                if(d.State.morning&&Game1.timeOfDay<1000)Watch(()=>{Language.Select(helper.GameContent.CurrentLocale);Open(null,false,false,"@morning");});
            }
            if(!n.late&&d.State.night&&Game1.timeOfDay>=2200&&
                (d.State.tasks.Exists(x=>!x.done&&x.day<=Diary.Today)||Game1.player.questLog.Any(q=>!q.completed.Value&&q.daysLeft.Value==1))){
                n.late=true;
                Game1.addHUDMessage(new HUDMessage(d.Pt?"Confira as pendências no Diário":"Check outstanding tasks in the diary"));
            }
        };
    }
    void BeginLive(){
        live??=MemoryMappedFile.CreateNew("CodexLive-"+Environment.ProcessId,16777216);
        requested??=Signal("request");updated??=Signal("updated");
        requested.Reset();updated.Reset();
        ResetRead();
    }
    void ResetRead(){
        liveDirty=false;lastMoney=Game1.player.Money;lastClock=Game1.timeOfDay;
        nextRead=Environment.TickCount64+2500;
    }
    void RefreshLive(){
        if(!Context.IsWorldReady||closing||panelOwner!=diaries.Value.Owner)return;
        bool manual=requested.WaitOne(0);
        if(!manual&&(Environment.TickCount64<nextRead||!liveDirty&&lastMoney==Game1.player.Money&&lastClock==Game1.timeOfDay))return;
        ResetRead();
        var d=diaries.Value;
        string data="",progress="";
        Watch(()=>{
            var goals=Perfection.Read();d.Update(goals,true);
            progress=Perfection.Snapshot(goals);
        });
        Watch(()=>data=d.ContextData());
        if(System.Text.Encoding.UTF8.GetByteCount(data)+System.Text.Encoding.UTF8.GetByteCount(progress)>16776000)data=progress="";
        using(var w=new BinaryWriter(live.CreateViewStream())){
            w.Write(session);w.Write(data);w.Write(progress);w.Write(session);
        }
        updated.Set();
    }
}

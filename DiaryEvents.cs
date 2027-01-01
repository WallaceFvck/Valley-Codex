using System;
using System.IO;
using System.IO.MemoryMappedFiles;
using System.Threading;
using Microsoft.Xna.Framework.Graphics;
using StardewModdingAPI;
using StardewModdingAPI.Utilities;
using StardewValley;

public partial class ModEntry
{
    readonly PerScreen<Diary> diaries=new(()=>new Diary());
    MemoryMappedFile replies;
    EventWaitHandle edited,saved;
    string session;
    Texture2D owl;

    void Watch(Action work)
    {
        try {work();}
        catch(Exception e){ Monitor.LogOnce("Diary: "+e,LogLevel.Warn); }
    }

    void StartDiary(IModHelper helper)
    {
        StartLive(helper);
        helper.Events.Content.AssetsInvalidated+=(_,e)=>{
            if(System.Linq.Enumerable.Any(e.NamesWithoutLocale,n=>n.Name.StartsWith("Data/Events/",StringComparison.OrdinalIgnoreCase)))
                diaries.Value.EventIndex=null;
        };
        helper.Events.GameLoop.SaveLoaded+=(_,_)=>Watch(()=>{
            var book=diaries.Value=new Diary{Content=helper.GameContent,GoalError=ex=>Monitor.LogOnce("Farm goals: "+ex,LogLevel.Warn),Pt=Language.Resolve(helper.GameContent.CurrentLocale)=="pt"};
            book.Load();
            Watch(book.StartAccounts);
            book.Update(silent:true);
        });
        helper.Events.GameLoop.ReturnedToTitle+=(_,_)=>{
            diaries.Value=new Diary();
            if(showing && Context.ScreenId==screen)dismiss.Set();
        };
        helper.Events.GameLoop.UpdateTicked+=(_,_)=>{
            if(Context.IsWorldReady)diaries.Value.ObserveBalance();
        };
        helper.Events.GameLoop.DayEnding+=(_,_)=>Watch(()=>diaries.Value.CloseAccounts());
        helper.Events.GameLoop.DayStarted+=(_,_)=>Watch(()=>{
            var d=diaries.Value;
            d.EventIndex=null;
            Watch(d.StartAccounts);
            if(!d.Ready || showing && screen==Context.ScreenId)return;
            d.Update(silent:true);
            if(d.State.notify && d.State.tasks.Exists(t=>!t.done && t.day<=Diary.Today))
                Game1.addHUDMessage(new HUDMessage(d.Pt?"Diário da Coruja • tarefas para hoje":"Owl Diary • tasks for today"));
        });
        helper.Events.Display.RenderedHud+=(_,e)=>{
            if(showing || !Context.IsWorldReady || !diaries.Value.HasPins)return;
            owl??=Helper.ModContent.Load<Texture2D>("Panel/icon.png");
            diaries.Value.Draw(e.SpriteBatch,owl);
        };
        helper.Events.Player.InventoryChanged+=(_,e)=>{
            if(!e.IsLocalPlayer || showing || !Context.IsWorldReady)return;
            var d=diaries.Value;
            if(d.State.tasks.Exists(t=>!t.done && t.kind=="item"))Watch(()=>d.Update());
        };
        helper.Events.GameLoop.OneSecondUpdateTicked+=(_,e)=>{
            if(!Context.IsWorldReady || showing && Context.ScreenId==screen)return;
            var d=diaries.Value;
            if(!d.Ready || !d.HasAuto)return;
            Watch(()=>{
                if(e.IsMultipleOf(1800) && d.HasPerfection)d.Update(Perfection.Read());
                else d.Update();
            });
        };
    }

    void WriteDiary(BinaryWriter writer)
    {
        replies??=MemoryMappedFile.CreateNew("CodexDiary-"+Environment.ProcessId,1048576);
        edited??=Signal("edit");
        saved??=Signal("saved");
        edited.Reset();
        session=Guid.NewGuid().ToString("N");
        writer.Write(session);
        string diary="";
        Watch(()=>{
            var d=diaries.Value;
            if(!d.Ready)return;
            d.Pt=Language.Code=="pt";
            d.Update(silent:true);
            diary=d.ContextData();
            if(System.Text.Encoding.UTF8.GetByteCount(diary)>13000000)diary="";
        });
        writer.Write(diary);
    }

    void ReadDiary()
    {
        if(edited==null || !edited.WaitOne(0) || !Context.IsWorldReady)return;
        Watch(()=>{
            using var reader=new BinaryReader(replies.CreateViewStream(0,0,MemoryMappedFileAccess.Read));
            var d=diaries.Value;
            if(!d.Ready || reader.ReadString()!=session)return;
            var json=reader.ReadString();
            if(reader.ReadString()!=session)return;
            uint id=reader.ReadUInt32();
            bool ok=false;
            try{
                d.Replace(json);
                liveDirty=ok=true;
            }finally{
                // Reserve the last 256 bytes for the disk commit receipt.
                using(var writer=new BinaryWriter(replies.CreateViewStream(1048320,256,MemoryMappedFileAccess.Write))){
                    writer.Write(session);writer.Write(id);writer.Write(ok);writer.Write(id);
                }
                saved.Set();
            }
        });
    }
}

using System;
using System.Diagnostics;
using System.IO;
using System.IO.MemoryMappedFiles;
using System.Runtime.InteropServices;
using System.Threading;
using Microsoft.Xna.Framework.Graphics;
using StardewModdingAPI;
using StardewModdingAPI.Events;
using StardewValley;
using StardewValley.Menus;

public class Settings
{
    public SButton OpenKey { get; set; } = SButton.F6;
    public SButton AskKey { get; set; } = SButton.F8;
}

public interface IConfigMenu
{
    void Register(IManifest mod, Action reset, Action save, bool titleScreenOnly);
    void AddKeybind(IManifest mod, Func<SButton> getValue, Action<SButton> setValue,
        Func<string> name, Func<string> tooltip, string fieldId);
}

public class ModEntry : Mod
{
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int processId);
    Settings config;
    Process panel;
    string panelLanguage;
    string Label(int index) {
        Language.Select(Helper.GameContent.CurrentLocale);
        return Language.T(index);
    }
    bool showing, closing;
    int screen;
    IClickableMenu original;
    Book book;
    MemoryMappedFile mail;
    EventWaitHandle reopen, hidden, dismiss;
    static EventWaitHandle Signal(string name) => new(false, EventResetMode.AutoReset, "CodexWiki-"+Environment.ProcessId+name);

    sealed class Book : IClickableMenu
    {
        public override void draw(SpriteBatch b)
        {
            b.Draw(Game1.fadeToBlackRect, Game1.graphics.GraphicsDevice.Viewport.Bounds, Microsoft.Xna.Framework.Color.Black * .45f);
            drawMouse(b);
        }
    }

    public override void Entry(IModHelper helper)
    {
        config=helper.ReadConfig<Settings>();
        helper.Events.GameLoop.GameLaunched += (_,_) => {
            TargetResolver.IndexMods(helper.ModRegistry);
            var api=helper.ModRegistry.GetApi<IConfigMenu>("spacechase0.GenericModConfigMenu");
            if(api==null) return;
            api.Register(ModManifest, ()=>config=new Settings(), ()=>{
                if(config.OpenKey==config.AskKey && config.OpenKey!=SButton.None){
                    config.AskKey=config.OpenKey==SButton.F8 ? SButton.F6 : SButton.F8;
                    Monitor.Log($"Duplicate binding. Ask key changed to {config.AskKey}.",LogLevel.Warn);
                }
                helper.WriteConfig(config);
            },false);
            api.AddKeybind(ModManifest,()=>config.OpenKey,v=>config.OpenKey=v,()=>Label(0),
                ()=>Label(0)+" • Esc → "+Label(9),"open");
            api.AddKeybind(ModManifest,()=>config.AskKey,v=>config.AskKey=v,()=>Label(3),
                ()=>Label(10)+" • Shift → Wiki","ask");
        };
        helper.Events.Input.ButtonPressed += Pressed;
        helper.Events.GameLoop.UpdateTicked += Tick;
    }

    void Pressed(object sender, ButtonPressedEventArgs e)
    {
        bool ask=e.Button==config.AskKey;
        if((!ask && e.Button!=config.OpenKey) || !Context.IsWorldReady) return;
        if(showing){
            if(!closing && screen==Context.ScreenId && panel is { HasExited:false }){
                Helper.Input.Suppress(e.Button);
                BringBack();
            }
            return;
        }
        if(!Context.IsPlayerFree && Game1.activeClickableMenu==null) return;
        Helper.Input.Suppress(e.Button);
        try {
            Language.Select(Helper.GameContent.CurrentLocale);
            Lookup target=ask ? TargetResolver.Resolve(e.Cursor) : null;
            if(ask && target==null){
                Game1.addHUDMessage(new HUDMessage(Language.T(3)+": "+Language.T(10)));
                return;
            }
            bool wiki=ask && (Helper.Input.IsDown(SButton.LeftShift) || Helper.Input.IsDown(SButton.RightShift));
            Open(target,wiki);
        } catch(Exception ex) {
            Monitor.Log(ex.ToString(),LogLevel.Error);
            Game1.addHUDMessage(new HUDMessage(Language.T(0)+" ⚠ (SMAPI)"));
        }
    }

    void BringBack()
    {
        // Windows allows the foreground game to grant focus to the waiting panel.
        AllowSetForegroundWindow(panel.Id);
        reopen.Set();
    }

    void Open(Lookup target, bool wiki)
    {
        // Only allocate communication handles after the first request.
        mail ??= MemoryMappedFile.CreateNew("CodexAsk-"+Environment.ProcessId,4096);
        reopen ??= Signal("show");
        hidden ??= Signal("hidden");
        dismiss ??= Signal("hide");
        using(var writer=new BinaryWriter(mail.CreateViewStream())){
            writer.Write(wiki ? "" : target?.Question ?? "");
            writer.Write(target?.Name ?? "");
            writer.Write(wiki);
            writer.Write((int)config.OpenKey);
            writer.Write(config.AskKey.ToString());
        }
        // A language switch starts a fresh hidden browser session.
        if(panel is { HasExited:false } && panelLanguage!=Language.Code){
            panel.Kill();
            panel.Dispose();
            panel=null;
        }
        if(panel!=null && !panel.HasExited) BringBack();
        else {
            panel?.Dispose();
            hidden.Reset(); dismiss.Reset(); reopen.Reset();
            var exe=Path.Combine(Helper.DirectoryPath,"Panel","Panel.exe");
            panelLanguage=Language.Code;
            panel=Process.Start(new ProcessStartInfo(exe,$"{GetForegroundWindow().ToInt64()} {Environment.ProcessId} {(int)config.OpenKey} {panelLanguage}"){UseShellExecute=false})
                ?? throw new InvalidOperationException("Panel.exe failed to start.");
        }
        screen=Context.ScreenId;
        original=Game1.activeClickableMenu;
        if(original==null) Game1.activeClickableMenu=book=new Book();
        showing=true;
        closing=false;
    }

    void Tick(object sender, UpdateTickedEventArgs e)
    {
        // Never wait on the UI process. No process or event polling while hidden.
        if(!showing || screen!=Context.ScreenId) return;
        bool done=hidden.WaitOne(0);
        if(!done && e.IsMultipleOf(15) && panel.HasExited){
            Monitor.Log($"Panel exited with code {panel.ExitCode}.",LogLevel.Warn);
            panel.Dispose();
            panel=null;
            done=true;
        }
        if(done){
            showing=false;
            if(book!=null && Game1.activeClickableMenu==book) Game1.exitActiveMenu();
            book=null;
            original=null;
        } else if(!closing && Game1.activeClickableMenu!=(book??original)){
            closing=true;
            dismiss.Set();
        }
    }
}

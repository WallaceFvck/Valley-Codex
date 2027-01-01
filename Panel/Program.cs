using System;
using static Language;
using System.Linq;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

partial class PanelWiki : Form {
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] static extern int AddFontResourceEx(string file,int flags,IntPtr reserved); struct Rect {public int X,Y,R,B;}
    readonly string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ValleyCodex");
    readonly Guide guide;
    Button star;
    string article, lookup, hotkey="F8";
    bool ready, fatal;
    string HelpText => ClientSize.Width<920?$"{hotkey} → {T(3)}    •    Ctrl + L → Wiki    •    Esc → {T(9)}":$"{hotkey} → {T(3)}     •     Shift + {hotkey} → Wiki     •     Ctrl + L → {T(2)}     •     Esc → {T(9)}";
    readonly WebView2 web = new WebView2 {Dock=DockStyle.Fill,DefaultBackgroundColor=Color.FromArgb(255,235,186)};
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]
    static extern IntPtr SendMessage(IntPtr window,int message,IntPtr wParam,string text);
    readonly TextBox query = new TextBox {MaxLength=256,Font=new Font("Segoe UI",12),BackColor=Color.FromArgb(255,246,213),BorderStyle=BorderStyle.FixedSingle};
    readonly Label status = new Label {UseCompatibleTextRendering=true,Dock=DockStyle.Bottom,Height=29,TextAlign=ContentAlignment.MiddleCenter,Text=T(0)+"…"};
    static string origin => Origin;
    static string Asset(string name){
        var text=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,name))
            .Replace("{{origin}}",origin).Replace("{{lang}}",Google);
        for(int i=0;i<22;i++)text=text.Replace("{{"+i+"}}",T(i));
        return text;
    }
    internal static bool WikiHost(Uri u)=>u.Host=="stardewvalleywiki.com" || u.Host.EndsWith(".stardewvalleywiki.com",StringComparison.Ordinal);
    static bool Allowed(string url)=>url=="about:blank" || (Uri.TryCreate(url,UriKind.Absolute,out var uri) && uri.Scheme=="https" && WikiHost(uri) && uri.UserInfo.Length==0 && uri.IsDefaultPort);
    string home=Asset("home.html").Replace("</style>",Asset("perfection.css")+Asset("diary.css")+Asset("overview.css")+Asset("agriculture.css")+Asset("stockroom.css")+Asset("operations.css")+Asset("advisor.css")+Asset("shell.css")+"</style>")
        .Replace("</html>","<script>"+Asset("perfection.js")+Asset("planner.js")+Asset("projects.js")+Asset("farmPlans.js")+Asset("stockroom.js")+Asset("operations.js")+Asset("agriculture.js")+Asset("overview.js")+Asset("advisor.js")+Asset("navigation.js")+Asset("diary.js")+"</script></html>");
    string progress="null";
    string saleTarget="";
    void RefreshProgress(){
        var core=web.CoreWebView2;
        if(core?.Source=="about:blank"){
            _=core.ExecuteScriptAsync(Local("window.updatePerfection("+progress+");window.updateDiary("+diary+",'"+session+"',"+(lastState==null?"null":"JSON.parse("+Decode(lastState)+")")+");"+(saleTarget=="@morning"?"window.openAdvisor(0);":saleTarget.Length>0?"window.openStock("+Decode(saleTarget)+");":openDiary?"window.openDiary();":"")));
            openDiary=false;saleTarget="";
            ApplyReview();
            ApplyLocal();
        }
    }
    Keys key=Keys.F6;
    readonly ToolTip tips=new ToolTip(); readonly System.Drawing.Text.PrivateFontCollection fonts=new System.Drawing.Text.PrivateFontCollection(); bool test;
    void Go(string path) {if(web.CoreWebView2!=null) web.CoreWebView2.Navigate(origin+path);}
    const string topics="Lendário|Peixes lendários|Lenda|Lenda II|Pesca|Peixes|Peixe-gelo|Tamboril|Carpa mutante|Peixe-carmim|Abóbora|Abigail|Árvores frutíferas|Árvore|Aldeões|Animais|Amizade|Aniversários|Apanhador de óleo|Artesanato|Aspersor|Aço|Baú|Barril|Carvão|Café|Calendário|Casamento|Caverna da Caveira|Centro Comunitário|Coleções|Construções|Clima|Conjuntos|Culinária|Estábulo|Estações|Estufa|Ferramentas|Festivais|Galpão|Galinha|Grão de café|Habilidades|Ilha Gengibre|Inverno|Irídio|Lavouras|Leite|Madeira de lei|Melão|Minas|Minério de irídio|Missões|Morango|Outono|Primavera|Profissões|Pântano|Queijo|Salmão|Sementes|Tesouro|Verão|Vulcão|Vinho|Óleo de trufas|Pêssego|Maçã|Romã|Coração|Relíquia|Fóssil|Pé de coelho|Pimentão|Rabanete|Tábua|Pólvora|Pão|Pássaro|Pérola";
    readonly WebView2 ai=new WebView2{Dock=DockStyle.Right,DefaultBackgroundColor=Color.FromArgb(255,237,189)};
    static bool IsGoogle(Uri u)=>u.Scheme=="https" && (u.Host=="www.google.com" || u.Host=="consent.google.com");
    string directTarget;
    void Route(string url){
        if(!Uri.TryCreate(url,UriKind.Absolute,out var u))return;
        if(IsGoogle(u) && u.AbsolutePath=="/url"){
            var q=System.Web.HttpUtility.ParseQueryString(u.Query);
            if(!Uri.TryCreate(q["url"]??q["q"],UriKind.Absolute,out u))return;
        }
        if((u.Scheme=="https"||u.Scheme=="http") && WikiHost(u)){
            if(u.Host==new Uri(origin).Host && u.AbsolutePath=="/mediawiki/index.php"){
                var search=System.Web.HttpUtility.ParseQueryString(u.Query)["search"];
                if(!string.IsNullOrWhiteSpace(search) && search.Length<=150){
                    query.Text=guide.Fix(search);
                    directTarget=origin+Uri.EscapeDataString(query.Text.Replace(' ','_'));
                    web.CoreWebView2.Navigate(directTarget);
                    return;
                }
            }
            var target="https://"+u.Host+u.PathAndQuery+u.Fragment;
            if(web.CoreWebView2.Source==target && u.Fragment==""){
                _=web.CoreWebView2.ExecuteScriptAsync("window.scrollTo(0,0)");
                return;
            }
            web.CoreWebView2.Navigate(target);
        } else status.Text="🔒 ↗";
    }
    void SetWikiMemory(){
        try{
            if(web.CoreWebView2!=null)
                web.CoreWebView2.MemoryUsageTargetLevel=Visible ? CoreWebView2MemoryUsageTargetLevel.Normal : CoreWebView2MemoryUsageTargetLevel.Low;
        }catch(Exception e) when(e is NotImplementedException || e is COMException || e is InvalidOperationException || e is NotSupportedException){
            // Older WebView2 versions can still display the guide.
            Debug.WriteLine(e.Message);
        }
    }
    void UpdateStar(){
        star.Enabled=article!=null;
        star.Text=guide.Starred(article)?"★":"☆";
        tips.SetToolTip(star,guide.Starred(article)?"− "+T(5)+" (Ctrl + D)":"+ "+T(5)+" (Ctrl + D)");
    }
    void ToggleStar(){
        if(article==null)return;
        if(!guide.Toggle(article)){status.Text="⚠ "+T(5)+" (100)";return;}
        UpdateStar();
        status.Text=guide.Starred(article)?"★ "+T(5):"☆ "+T(5);
    }
    void OpenTarget(){
        var name=lookup;
        lookup=null;
        if(string.IsNullOrWhiteSpace(name)){Home();return;}
        query.Text=guide.Fix(name);
        Go("mediawiki/index.php?search="+Uri.EscapeDataString(query.Text)+"&go=Go");
    }
    void Search() {
        query.Text=guide.Fix(query.Text);
        if(Code=="pt" && query.Text=="Peixes lendários"){Go("Peixes#Peixes_Lend%C3%A1rios");return;}
        if(query.Text.Length==0){query.Focus();status.Text=T(4);return;}
        Go("mediawiki/index.php?title=Special:Search&search="+Uri.EscapeDataString(query.Text.Trim()));
    }
    void Home(){if(web.CoreWebView2!=null) web.NavigateToString(home.Replace("HOME_TOKEN",homeId).Replace("ASK_BINDING",System.Web.HttpUtility.JavaScriptStringEncode(hotkey)).Replace("<!--shelf-->",guide.Shelf()));}
    async void NavigateStep(bool forward){
        var core=web.CoreWebView2;
        if(core==null)return;
        try{
            if(core.Source=="about:blank" && await core.ExecuteScriptAsync("window.codexStep?.("+(forward?"true":"false")+")")=="true")return;
            if(forward){if(core.CanGoForward)core.GoForward();}
            else if(core.CanGoBack)core.GoBack();
        }catch(Exception ex) when(ex is InvalidOperationException || ex is COMException){Debug.WriteLine(ex);}
    }
    bool Shortcut(Keys k) {
        if(k==Keys.Escape || (k==key && k>=Keys.F1 && k<=Keys.F24)) {BeginInvoke(new Action(Close));return true;}
        if(k==(Keys.Control|Keys.D)){ToggleStar();return true;}
        if(k==(Keys.Alt|Keys.Left)){NavigateStep(false);return true;}
        if(k==(Keys.Alt|Keys.Right)){NavigateStep(true);return true;}
        if(k==Keys.F5 && web.CoreWebView2!=null){web.Reload();return true;}
        if(k==(Keys.Control|Keys.L)){query.Focus();query.SelectAll();return true;}
        return false;
    }
    protected override bool ProcessCmdKey(ref Message msg, Keys k)=>Shortcut(k)||base.ProcessCmdKey(ref msg,k);
    PanelWiki(bool testing){
        test=testing;

        var localFont=Path.Combine(folder,"ValeLocal.ttf");
        if(test) folder=Path.Combine(Path.GetTempPath(),"CodexCheck-"+Process.GetCurrentProcess().Id);
        guide=new Guide(folder,Code=="pt" ? topics : string.Join("|",Enumerable.Range(12,10).Select(T)));
        VisibleChanged+=(_,__)=>SetWikiMemory();
        Text=T(0);
        ShowInTaskbar=false;
        FormBorderStyle=FormBorderStyle.None;
        StartPosition=FormStartPosition.Manual;
        BackColor=Color.FromArgb(103,47,24);
        ForeColor=Color.FromArgb(255,229,157);
        Padding=new Padding(6);
        Font=new Font("Segoe UI",10,FontStyle.Bold);
        string faceCss="";
        var bundled=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Jersey10-Regular.ttf");
        var compatible=Path.Combine(Path.GetDirectoryName(localFont),"ValeLocal-Windows.ttf");
        if(!File.Exists(localFont)||File.GetLastWriteTimeUtc(compatible)<File.GetLastWriteTimeUtc(localFont))compatible=null;
        foreach(var file in new[]{localFont,compatible,bundled}){
            if(!File.Exists(file))continue;
            try{
                // The native search field uses GDI. Skip faces it can't load, even if WebView accepts them.
                if(AddFontResourceEx(file,16,IntPtr.Zero)==0)continue;
                fonts.AddFontFile(file);
                var data=Convert.ToBase64String(File.ReadAllBytes(file));
                faceCss="@font-face{font-family:ValeLocal;src:url(data:font/ttf;base64,"+data+") format('truetype');font-display:block}";
                var family=fonts.Families.First();
                Font=new Font(family,20,FontStyle.Regular,GraphicsUnit.Pixel);
                status.Font=new Font(family,18,FontStyle.Regular,GraphicsUnit.Pixel);
                query.Font=new Font(family,20,FontStyle.Regular,GraphicsUnit.Pixel);
                query.ForeColor=Color.FromArgb(99,46,26);
                status.ForeColor=Color.FromArgb(255,235,185);
                break;
            }catch(Exception e) when(e is IOException || e is UnauthorizedAccessException || e is ArgumentException || e is ExternalException){
                Debug.WriteLine(e.Message);
            }
        }
        var bar=new TableLayoutPanel{Name="toolbar",Dock=DockStyle.Top,Height=54,ColumnCount=9,RowCount=1,BackColor=Color.FromArgb(177,85,36),Padding=new Padding(4)};
        foreach(int w in new[]{44,44,100,0,98,66,44,360,44}) bar.ColumnStyles.Add(new ColumnStyle(w==0?SizeType.Percent:SizeType.Absolute,w==0?100:w));
        Button Button(string text,Action click){
            var b=new Button{UseCompatibleTextRendering=true,Font=Font,Text=text,Dock=DockStyle.Fill,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(255,202,108),ForeColor=BackColor,Cursor=Cursors.Hand};
            b.FlatAppearance.BorderSize=2;
            b.Click+=(_,e)=>click();
            bar.Controls.Add(b);return b;
        }
        tips.SetToolTip(Button("◀",()=>{NavigateStep(false);}),Code=="pt"?"Página anterior":"Previous page");
        tips.SetToolTip(Button("▶",()=>{NavigateStep(true);}),Code=="pt"?"Próxima página":"Next page");
        Button(T(1),()=>{
            if(web.CoreWebView2?.Source=="about:blank"&&diary!="null")
                _=web.CoreWebView2.ExecuteScriptAsync(Local("window.codexHome()"));
            else Home();
        });
        query.Dock=DockStyle.Fill;
        query.Margin=new Padding(6,8,6,0);
        query.AccessibleName=T(2)+" • Wiki";
        query.HandleCreated+=(_,__)=>SendMessage(query.Handle,0x1501,new IntPtr(1),Code=="pt"?"Pesquisar na Wiki…":"Search the Wiki…");
        query.KeyDown+=(_,e)=>{if(e.KeyCode==Keys.Enter){e.SuppressKeyPress=true;Search();}};
        tips.SetToolTip(query,T(2)+" • Wiki (Ctrl + L)");bar.Controls.Add(query);
        Button(T(2),Search);
        tips.SetToolTip(Button("Wiki",()=>Go("")),Code=="pt"?"Abrir a página inicial da wiki":"Open the wiki homepage");
        star=Button("☆",ToggleStar);
        star.Font=new Font("Segoe UI Symbol",15);
        UpdateStar();
        var title=new Button{UseCompatibleTextRendering=true,Font=Font,Text=T(3),Dock=DockStyle.Fill,FlatStyle=FlatStyle.Flat,TextAlign=ContentAlignment.MiddleCenter,BackColor=Color.FromArgb(137,65,30),ForeColor=Color.FromArgb(255,240,190),Margin=new Padding(1)};
        title.FlatAppearance.BorderColor=Color.FromArgb(89,42,21);
        title.FlatAppearance.BorderSize=2;
        using(var logo=Image.FromFile(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"icon.png")))
            title.Image=new Bitmap(logo,36,36);
        using(var png=new MemoryStream()){
            title.Image.Save(png,System.Drawing.Imaging.ImageFormat.Png);
            owlIcon="data:image/png;base64,"+Convert.ToBase64String(png.ToArray());
            home=home.Replace("OWL_ICON",owlIcon);
        }
        title.ImageAlign=ContentAlignment.MiddleLeft;
        title.Padding=new Padding(2,0,0,0);
        bar.Controls.Add(title);
        title.Cursor=Cursors.Hand;
        bool expanded=false;
        void LayoutOwl(){
            int width=Math.Max(290,Math.Min(530,ClientSize.Width/3));
            nest.Width=expanded?width:0;
            bool compact=ClientSize.Width<880;
            bar.ColumnStyles[7].Width=compact?151:220;
            bar.ColumnStyles[2].Width=compact?90:100;
            bar.ColumnStyles[4].Width=104;
            title.Text="    "+(compact?(Code=="pt"?"Coruja":"Owl"):T(3))+(expanded?"  −":"  +");
            tips.SetToolTip(title,expanded?(Code=="pt"?"Recolher coruja":"Collapse Owl"):(Code=="pt"?"Expandir coruja":"Expand Owl"));
        }
        showOwl=value=>{expanded=value;LayoutOwl();};
        title.Click+=(_,__)=>showOwl(!expanded);
        Resize+=(_,__)=>LayoutOwl();
        Button("✕",Close);
        query.AutoCompleteMode=AutoCompleteMode.Suggest;
        query.AutoCompleteSource=AutoCompleteSource.CustomSource;
        foreach(var item in guide.Suggestions)query.AutoCompleteCustomSource.Add(item);
        ai.TabStop=false;ai.Dock=DockStyle.None;ai.Bounds=new Rectangle(-560,0,530,750);
        Controls.Add(ai);nest.Controls.Add(chat);
        Controls.Add(web);Controls.Add(nest);Controls.Add(bar);Controls.Add(status);
        LayoutOwl();
        Shown+=async (_,e)=>{
            try{
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(folder,"WebView"));
                await web.EnsureCoreWebView2Async(env);
                var core=web.CoreWebView2;
                core.WebMessageReceived+=DiaryMessage;
                core.Settings.AreDevToolsEnabled=false;
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.DownloadStarting+=(_,a)=>a.Cancel=true;
                core.PermissionRequested+=(_,a)=>a.State=CoreWebView2PermissionState.Deny;
                core.NewWindowRequested+=(_,a)=>{a.Handled=true;if(Allowed(a.Uri))core.Navigate(a.Uri);};
                core.NavigationStarting+=(_,a)=>{
                    a.Cancel=!Allowed(a.Uri) && !a.Uri.StartsWith("data:text/html",StringComparison.OrdinalIgnoreCase);
                    if(!a.Cancel && a.Uri!=directTarget)directTarget=null;
                    if(!a.Cancel){article=null;UpdateStar();}
                    status.Text=a.Cancel?"🔒 ↗":"…";
                };
                web.KeyDown+=(_,a)=>{if(Shortcut(a.KeyData))a.Handled=true;};

                home=home.Replace("</style>",faceCss+"body,small,h1,nav a,section a{font-family:ValeLocal,Segoe UI!important}body{font-size:20px}small{font-size:19px}main{background:linear-gradient(#ffedbd,#ffd080)}nav a{box-shadow:inset 0 -5px #ffcf80,0 4px #98451f}</style>");
                string css=faceCss+Asset("theme.css");
                await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                    if(top===self && (location.hostname==='stardewvalleywiki.com'||location.hostname.endsWith('.stardewvalleywiki.com'))){
                        const style=document.createElement('style');
                        style.textContent=`"+css+@"`;
                        const gate=new MutationObserver(()=>{
                            const root=document.documentElement;
                            if(!root)return;
                            root.style.setProperty('opacity','0','important');
                            if(document.head){document.head.append(style);gate.disconnect();}
                        });
                        gate.observe(document,{childList:true,subtree:true});
                        document.addEventListener('DOMContentLoaded',async ()=>{
                            gate.disconnect();
                            const root=document.documentElement;
                            if(!document.querySelector('#mw-content-text')){
                                style.remove();root.style.removeProperty('opacity');return;
                            }
                            document.head.append(style);
                            if(getComputedStyle(root).getPropertyValue('--codex-themed').trim()!=='1'){
                                document.body.textContent='Valley Codex / CSS / F5';
                                root.style.removeProperty('opacity');return;
                            }
                            try{
                                "+Asset("sidebar.js")+@"
                            }finally{
                                await document.fonts.load('20px ValeLocal').catch(()=>{});
                                root.style.removeProperty('opacity');
                            }
                        },{once:true});
                    }");
                core.SourceChanged+=(_,a)=>{
                    if(!a.IsNewDocument){
                        article=Guide.Article(core.Source);
                        UpdateStar();
                        status.Text=HelpText;
                    }
                };

                core.DOMContentLoaded+=async (_,a)=>{
                    var page=core.Source;
                    if(Guide.Article(page)==null)return;
                    try{
                        var loaded=await core.ExecuteScriptAsync("!!document.querySelector('#mw-content-text')");
                        if(!IsDisposed && loaded=="true" && core.Source==page){
                            article=Guide.Article(page);
                            UpdateStar();
                        }
                    } catch(Exception ex) when(ex is InvalidOperationException || ex is COMException){Debug.WriteLine(ex.Message);}
                };
                core.NavigationCompleted+=async (_,a)=>{
                    if(a.WebErrorStatus==CoreWebView2WebErrorStatus.OperationCanceled)return;
                    if(directTarget!=null && core.Source==directTarget && a.HttpStatusCode==404){
                        directTarget=null;
                        lookup=query.Text;
                        OpenTarget();
                        return;
                    }
                    article=a.IsSuccess?Guide.Article(core.Source):null;
                    guide.Visit(article);
                    UpdateStar();
                    if(!a.IsSuccess)status.Text="⚠ Wiki • F5 ↻";
                    else if(status.Text=="…")status.Text=HelpText;
                    RefreshProgress();
                    if(test)await RunChecks();
                };
                ready=true;
                SetWikiMemory();
                OpenTarget();
                query.Focus();
                await CreateChat(env,faceCss);
                startAi=()=>StartAI(env,faceCss);
                if(onlineRequested)EnsureOnline();
                ShowDraft();
            } catch(Exception ex){
                fatal=true;
                Environment.ExitCode=1;
                status.Text="⚠ "+T(0)+" • Esc";
                Debug.WriteLine(ex);
                if(test){File.WriteAllText("check.txt",ex.ToString());Close();}
            }
        };
    }
    // Keep the guide above a borderless game, but relinquish the top layer on Alt+Tab.
    void Present(IntPtr gameWindow){
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        if(!Visible)Show();
        TopMost=true;
        BringToFront();
        Activate();
        SetForegroundWindow(Handle);
        var foreground=GetForegroundWindow();
        if(foreground!=Handle && foreground!=gameWindow && !ContainsFocus)TopMost=false;
    }

    Func<System.Threading.Tasks.Task> startAi;
    bool onlineRequested;
    string draft;
    void ShowDraft(){
        if(!chatReady||string.IsNullOrEmpty(draft))return;
        Chat("compose("+Decode(draft)+")");draft=null;
    }
    void EnsureOnline(){
        onlineRequested=true;
        var launch=startAi;
        if(launch==null)return;
        startAi=null;
        _=launch();
    }
    async System.Threading.Tasks.Task StartAI(CoreWebView2Environment env,string faceCss){
        try{
                var options=env.CreateCoreWebView2ControllerOptions();
                options.IsInPrivateModeEnabled=true;
                await ai.EnsureCoreWebView2Async(env,options);
                var google=ai.CoreWebView2;
                google.Settings.AreDefaultContextMenusEnabled=false;
                google.Settings.AreDevToolsEnabled=false;
                google.DownloadStarting+=(_,a)=>a.Cancel=true;
                google.PermissionRequested+=(_,a)=>a.State=CoreWebView2PermissionState.Deny;
                google.WebMessageReceived+=(_,a)=>{
                    if(!Uri.TryCreate(a.Source,UriKind.Absolute,out var page) || !IsGoogle(page))return;
                    string url;
                    try {url=a.TryGetWebMessageAsString();}
                    catch(ArgumentException){return;}
                    if(url?.Length<=4096 && Allowed(url) && url!="about:blank")Route(url);
                };
                google.NewWindowRequested+=(_,a)=>{a.Handled=true;Route(a.Uri);};
                google.NavigationStarting+=(_,a)=>{
                    if(Uri.TryCreate(a.Uri,UriKind.Absolute,out var u)&&IsGoogle(u)&&u.AbsolutePath!="/url"&&u.AbsolutePath!="/goto")return;
                    a.Cancel=true;Route(a.Uri);
                };
                ai.KeyDown+=(_,a)=>{if(Shortcut(a.KeyData))a.Handled=true;};
                await google.AddScriptToExecuteOnDocumentCreatedAsync("if(top===self && location.hostname==='www.google.com'){document.addEventListener('DOMContentLoaded',()=>{let s=document.createElement('style');s.textContent=`"+faceCss+Asset("assistant.css")+"`;document.head.append(s);})}");
                await google.AddScriptToExecuteOnDocumentCreatedAsync(Asset("assistant.js"));
                google.Navigate("https://www.google.com/search?udm=50&hl="+Google);
                google.NavigationCompleted+=(_,a)=>{
                    if(a.WebErrorStatus==CoreWebView2WebErrorStatus.OperationCanceled)return;
                    aiFailed=!a.IsSuccess;
                    if(aiFailed){
                        status.Text="⚠ "+T(3)+" ↻";
                        FailOwl();
                    }
                };
        }catch(Exception ex){
            Debug.WriteLine(ex);
            FailOwl();
            status.Text="⚠ "+T(3)+" • Wiki ✓";
        }
    }
    string pending;
    bool busy,aiFailed;
    int requestId;
    int attempts;
    void Receive(string pid){
        using var map=System.IO.MemoryMappedFiles.MemoryMappedFile.OpenExisting("CodexAsk-"+pid,System.IO.MemoryMappedFiles.MemoryMappedFileRights.Read);
        using var reader=new BinaryReader(map.CreateViewStream(0,0,System.IO.MemoryMappedFiles.MemoryMappedFileAccess.Read));
        requestId++;
        draft=reader.ReadString();pending="";
        string target=reader.ReadString();
        bool wikiOnly=reader.ReadBoolean();
        key=(Keys)reader.ReadInt32();
        hotkey=reader.ReadString();
        var snapshot=reader.ReadString();
        progress=snapshot.Length==0 ? "null" : snapshot;
        processId=pid;
        session=reader.ReadString();
        string data=reader.ReadString();
        diary=data.Length==0?"null":data;
        lastState=null;
        openDiary=reader.ReadBoolean();
        saleTarget=reader.ReadString();
        if(draft.Length>0){
            planning=false;replies.Stop();queuedReview=null;
        }else if(awaitingReply){
            replies.Start();
        }
        if(draft.Length>0){showOwl(true);ShowDraft();}
        if((openDiary || saleTarget.Length>0) && ready && web.CoreWebView2.Source!="about:blank")Home();
        else RefreshProgress();
        if(target.Length>0)query.Text=target;
        if(wikiOnly){
            lookup=target;
            if(ready)OpenTarget();
        }
        if(draft?.Length>0)status.Text=T(3)+" → "+target;
        else if(ready && !wikiOnly)status.Text=HelpText;
        attempts=0;
    }
    async void Deliver(){
        if(busy || !Visible || string.IsNullOrEmpty(pending))return;
        if(++attempts>125){FailOwl();return;}
        if(!chatReady)return;
        if(shownRequest!=requestId){
            shownRequest=requestId;
            Chat("begin("+Decode(pending)+","+(planning?"true":"false")+")");
        }
        if(ai.CoreWebView2==null)return;
        busy=true;
        int id=requestId;
        var question=pending;
        try{
            var encoded=Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(question));
            string result=await ai.CoreWebView2.ExecuteScriptAsync("window.codexAsk?.('"+encoded+"')");
            if(id!=requestId || pending!=question)return;
            if(result=="true"){
                pending=null;checks=0;awaitingReply=true;replies.Start();
                status.Text=T(3)+"…";
            } else if(result=="false"){
                FailOwl();
            }
        }catch(Exception){if(id!=requestId)return;FailOwl();}
        finally{busy=false;}
    }
    [STAThread] static void Main(string[] args){
        SetProcessDPIAware();Application.EnableVisualStyles();
        bool testing=args.Length>0 && args[0]=="test";
        Language.Select(testing ? (args.Length>1 ? args[1] : "pt") : args.Length==4 ? args[3] : "en");
        using var f=new PanelWiki(testing);
        var area=Screen.PrimaryScreen.WorkingArea;
        IntPtr gameWindow=IntPtr.Zero;
        using var timer=new Timer{Interval=200};
        System.Threading.RegisteredWaitHandle openWait=null,closeWait=null;
        if(args.Length==4){
            gameWindow=new IntPtr(long.Parse(args[0]));
            var game=Process.GetProcessById(int.Parse(args[1]));
            var gameHandle=game.Handle;
            System.Threading.ThreadPool.QueueUserWorkItem(_=>{
                game.WaitForExit();
                try { f.BeginInvoke(new Action(()=>{f.Dispose();Application.ExitThread();})); }
                catch(InvalidOperationException) {}
                System.Threading.Thread.Sleep(1200);
                Environment.Exit(0);
            }); f.key=(Keys)int.Parse(args[2]);

            System.Threading.EventWaitHandle Signal(string name)=>System.Threading.EventWaitHandle.OpenExisting("CodexWiki-"+args[1]+name);
            var reopen=Signal("show");var hidden=Signal("hidden");var dismiss=Signal("hide");
            f.Receive(args[1]);
            f.startDelivery=()=>timer.Start();
            f.Deactivate+=(_,__)=>{if(f.TopMost)f.TopMost=false;};
            f.FormClosing+=(_,e)=>{
                if(e.CloseReason!=CloseReason.UserClosing || f.fatal)return;
                e.Cancel=true;
                timer.Stop();
                f.replies.Stop();
                if(!string.IsNullOrEmpty(f.pending))f.FailOwl();
                f.pending=null;
                f.TopMost=false;
                if(f.ContainsFocus || GetForegroundWindow()==f.Handle)SetForegroundWindow(gameWindow);
                f.Hide();
                hidden.Set();
            };
            // The waiting thread never touches the controls. No polling while hidden.
            void Post(Action action){
                try { f.BeginInvoke(action); } catch(InvalidOperationException) { }
            }
            timer.Tick+=(_,__)=>{
                if(!f.Visible || string.IsNullOrEmpty(f.pending))timer.Stop();
                else f.Deliver();
            };
            f.Shown+=(_,__)=> {
                var saved=Signal("saved");
                System.Threading.ThreadPool.RegisterWaitForSingleObject(saved,(_,__)=>Post(f.ReadSaveResult),null,-1,false);
                var updated=System.Threading.EventWaitHandle.OpenExisting("CodexWiki-"+args[1]+"updated");
                System.Threading.ThreadPool.RegisterWaitForSingleObject(updated,(_,__)=>Post(f.ReadLive),null,-1,false);
                openWait=System.Threading.ThreadPool.RegisterWaitForSingleObject(reopen,(_,__)=>Post(()=>{
                    if(f.IsDisposed)return;
                    if(f.Visible){f.Present(gameWindow);return;}
                    Fit();
                    f.Receive(args[1]);
                    f.Present(gameWindow);
                    if(!string.IsNullOrEmpty(f.pending))timer.Start();
                }),null,-1,false);
                closeWait=System.Threading.ThreadPool.RegisterWaitForSingleObject(dismiss,(_,__)=>Post(()=>{
                    if(f.Visible)f.Close();
                }),null,-1,false);
                if(!string.IsNullOrEmpty(f.pending))timer.Start();
                f.Present(gameWindow);
            };
        }
        void Fit(){
            if(GetWindowRect(gameWindow,out var r)){
                var bounds=Rectangle.Intersect(Screen.FromHandle(gameWindow).WorkingArea,Rectangle.FromLTRB(r.X,r.Y,r.R,r.B));
                if(bounds.Width>=750 && bounds.Height>=420)area=bounds;
                else area=Screen.FromHandle(gameWindow).WorkingArea;
            }
            int w=Math.Min(1680,area.Width*94/100),h=Math.Min(960,area.Height*92/100);
            f.Bounds=new Rectangle(area.X+(area.Width-w)/2,area.Y+(area.Height-h)/2,w,h);
        }
        Fit();
        if(f.test) f.Opacity=0;
        
        Application.Run(f);
        openWait?.Unregister(null);
        closeWait?.Unregister(null);
        
    }
}

using System;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using static Language;

partial class PanelWiki
{
    readonly WebView2 chat=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=Color.FromArgb(255,235,186)};
    readonly Panel nest=new Panel{Dock=DockStyle.Right};
    readonly Timer replies=new Timer{Interval=550};
    Action<bool> showOwl;
    bool chatReady, planning, polling, openDiary,awaitingReply;
    int checks,shownRequest=-1;
    string lastReply,queuedReview,owlIcon;
    void Chat(string script){
        if(chatReady && !IsDisposed)_=chat.CoreWebView2.ExecuteScriptAsync(script);
    }
    void FailOwl(){
        awaitingReply=false;replies.Stop();pending=null;planning=false;
        Chat("failed()");
        status.Text=T(3)+" • "+(Code=="pt"?"Consulta indisponível":"Request unavailable");
    }
    void QueueOwl(string question,bool plan){
        if(string.IsNullOrWhiteSpace(question)||question.Length>4000)return;
        EnsureOnline();
        requestId++;attempts=0;checks=0;planning=plan;pending=question;
        awaitingReply=false;replies.Stop();showOwl(true);
        if(aiFailed && ai.CoreWebView2!=null){
            aiFailed=false;
            ai.CoreWebView2.Navigate("https://www.google.com/search?udm=50&hl="+Google);
        }
        status.Text=T(3)+"…";
        startDelivery?.Invoke();
    }
    void Review(string json){
        queuedReview=json;
        if(web.CoreWebView2.Source!="about:blank")Home();
        else ApplyReview();
    }
    void ApplyReview(){
        if(queuedReview==null)return;
        _=web.CoreWebView2.ExecuteScriptAsync(Local("window.importPlan("+queuedReview+")"));
        queuedReview=null;
    }
    string localQuery;
    async void ApplyLocal(){
        if(localQuery==null||web.CoreWebView2?.Source!="about:blank")return;
        var text=localQuery;
        localQuery=null;
        try{
            var result=await web.CoreWebView2.ExecuteScriptAsync(Local("window.owlReply("+Decode(text)+")"));
            if(!IsDisposed)Chat("answer("+(result=="null"?"{local:true,text:"+Decode(Code=="pt"?"Abra uma fazenda para consultar.":"Load a farm to ask.")+"}":result)+")");
        }catch(Exception ex){System.Diagnostics.Debug.WriteLine(ex);Chat("failed()");}
    }
    async Task CreateChat(CoreWebView2Environment env,string font){
        await chat.EnsureCoreWebView2Async(env);
        var core=chat.CoreWebView2;
        core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;
        core.Settings.IsStatusBarEnabled=false;
        core.NewWindowRequested+=(_,e)=>e.Handled=true;
        core.NavigationStarting+=(_,e)=>e.Cancel=e.Uri!="about:blank"&&!e.Uri.StartsWith("data:text/html");
        core.WebMessageReceived+=(_,e)=>{
            if(e.Source!="about:blank")return;
            var msg=e.TryGetWebMessageAsString();
            if(msg.StartsWith("local|")&&msg.Length<=4006){
                localQuery=msg.Substring(6);
                Chat("begin("+Decode(localQuery)+",false,true)");
                if(web.CoreWebView2.Source!="about:blank")Home();
                else ApplyLocal();
            }
            else if(msg.StartsWith("view|")&&msg.Length<=4096){
                var parts=msg.Split(new[]{'|'},3);
                if(parts.Length==3&&int.TryParse(parts[1],out var view)&&view>=0&&view<=11&&web.CoreWebView2.Source=="about:blank")
                    _=web.CoreWebView2.ExecuteScriptAsync(Local("window.openAdvisor("+view+","+Decode(parts[2])+")"));
            }
            else if(msg.StartsWith("ask|"))QueueOwl(msg.Substring(4),false);
            else if(msg.StartsWith("plan|"))QueueOwl(msg.Substring(5),true);
            else if(msg.StartsWith("wiki|")&&Allowed(msg.Substring(5)))Route(msg.Substring(5));
            else if(msg.StartsWith("review|"))Review(Decode(msg.Substring(7)));
        };
        chat.KeyDown+=(_,e)=>{if(Shortcut(e.KeyData))e.Handled=true;};
        core.NavigationCompleted+=(_,e)=>{chatReady=e.IsSuccess;ShowDraft();};
        chat.NavigateToString(Asset("owl.html").Replace("OWL_ICON",owlIcon).Replace("</style>",font+"</style>"));
        replies.Tick+=async (_,__)=>{
            if(!Visible || polling || ai.CoreWebView2==null)return;
            if(++checks>100){FailOwl();return;}
            polling=true;
            var ticket=requestId;
            try{
                var data=await ai.CoreWebView2.ExecuteScriptAsync("window.codexRead?.()");
                if(ticket!=requestId||data=="null"||!data.StartsWith("{"))return;
                awaitingReply=false;replies.Stop();
                if(planning && web.CoreWebView2.Source=="about:blank"){
                    var verified=await web.CoreWebView2.ExecuteScriptAsync(Local("window.resolveProjectReply?.(("+data+").text)"));
                    if(ticket!=requestId)return;
                    if(verified.StartsWith("\""))data="{text:"+verified+",links:[]}";
                }
                lastReply="("+data+").text";
                Chat("answer("+data+")");
                status.Text=HelpText;
                if(planning){
                    planning=false;
                    if(web.CoreWebView2.Source=="about:blank")
                        await web.CoreWebView2.ExecuteScriptAsync(Local("window.offerPlan("+lastReply+")"));
                }
            }catch(Exception ex){System.Diagnostics.Debug.WriteLine(ex.Message);if(ticket==requestId)FailOwl();}
            finally{polling=false;}
        };
        FormClosed+=(_,__)=>replies.Dispose();
    }
}

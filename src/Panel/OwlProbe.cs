#if LIVE_CHECKS
using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
partial class PanelWiki {
 async Task ProbeOwl(){
   void Log(string s)=>File.AppendAllText("probe.txt",s+Environment.NewLine);
   File.WriteAllText("probe.txt","begin\n");
   for(int i=0;i<100 && (!chatReady||ai.CoreWebView2==null);i++)await Task.Delay(200);
   var g=ai.CoreWebView2;
   var w=web.CoreWebView2;
   var o=chat.CoreWebView2;
   async Task Snap(CoreWebView2 core,string name){
     using var f=File.Create(name+".png");
     await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
   }
   using var delivery=new System.Windows.Forms.Timer{Interval=200};
   delivery.Tick+=(_,__)=>{if(string.IsNullOrEmpty(pending))delivery.Stop();else Deliver();};
   startDelivery=()=>delivery.Start();
   showOwl(false);Log("min "+nest.Width);showOwl(true);Log("max "+nest.Width);
   session="demo";
   diary=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,@"..\..\..\..\..\tests\diary-test.json"));
   diary=diary.Replace("\"windows\": {}", "\"windows\":{\"Bagre\":{\"id\":\"(O)143\"},\"Enguia\":{\"id\":\"(O)148\"}}");
   progress=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,@"..\..\..\..\..\tests\progress-test.json"));
   openDiary=true;RefreshProgress();
   await Task.Delay(600);
   await Snap(o,"owl-home");
   Log(await w.ExecuteScriptAsync(@"(()=>{
    const root=document.querySelector('#diary');
    root.querySelectorAll('.tabs button')[4].click();
    const p=root.querySelector('textarea');
    p.value='Sugira 3 tarefas de pesca. Inclua Pescar 7 peixes, Pescar um Bagre no rio e Pescar uma Enguia após as 16h.';
    p.dispatchEvent(new Event('input'));
    root.querySelector('.primary').nextElementSibling.click();
    const btn=root.querySelector('.planner .primary');btn.click();
    return btn.innerText;
   })()"));
   for(int i=0;i<80;i++){
     await Task.Delay(500);
     if(i%10==4){
       Log("poll "+i+" "+await g.ExecuteScriptAsync("[location.pathname,document.querySelectorAll('.Zkbeff').length,document.querySelector('.Zkbeff')?.innerText.slice(0,500),typeof window.codexRead]"));
     }
     if(lastReply!=null)break;
   }
   await Task.Delay(600);
   Log("reply "+await o.ExecuteScriptAsync("document.body.innerText.slice(-900)"));
   await Snap(o,"owl");
   await Snap(w,"review");
   Log("drafts "+await w.ExecuteScriptAsync("document.querySelectorAll('#diary .draft').length"));
   Log("commit "+await w.ExecuteScriptAsync("(()=>{if(!document.querySelector('#diary .draft'))return false;document.querySelector('#diary .primary').click();return document.querySelectorAll('#diary .entry').length})()"));
   await Task.Delay(300);
   Log("saved "+(lastState?.Length??0));
   if(lastReply!=null){
    var first=lastReply;
    await o.ExecuteScriptAsync("text.value='Qual isca posso usar para pescar? Resuma em duas frases.';text.form.requestSubmit()");
    for(int i=0;i<80 && first==lastReply;i++)await Task.Delay(500);
    Log("follow-up "+(first!=lastReply)+" "+await o.ExecuteScriptAsync("document.querySelector('article:last-child')?.innerText.slice(0,400)"));
    await Snap(o,"followup");
   }
   if(!string.IsNullOrEmpty(lastState))Log("auto "+lastState.Contains("\"kind\":\"species\""));
   Log("end");
 }
}
#endif

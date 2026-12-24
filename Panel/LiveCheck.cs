#if LIVE_CHECKS
using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
partial class PanelWiki {
    async Task LiveCheck(){
        var google=ai.CoreWebView2;
        var core=web.CoreWebView2;
        void Log(string s)=>File.AppendAllText("rodada.txt",s+Environment.NewLine);
        File.WriteAllText("rodada.txt","");
        async Task Wiki(){
            foreach(var q in new[]{"glacierfish","crimsonfish","skull cavern","prismatic shard","ancient fruit","iridium ore","peixes lendarios"}){
                query.Text=q;Search();
                await Task.Delay(2500);
                Log(q+" "+await core.ExecuteScriptAsync("[location.pathname,location.hash,document.title,document.querySelector('.mw-search-result-heading')?.innerText,document.body.scrollWidth-innerWidth]"));
            }
        }
        var wiki=Wiki();
        ai.Width=510; int i=0;
        foreach(var q in new[]{"Onde pescar os peixes lendários no Stardew Valley?", "E o Peixe-gelo, qual horário?"}){
            i++;
            var sample=Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(q));
            for(int t=0;t<50;t++){
                string ok=await google.ExecuteScriptAsync("window.codexAsk?.('"+sample+"')");
                if(ok=="true" || ok=="false"){Log(q+" "+ok);break;}
                await Task.Delay(200);
            }
            await Task.Delay(1500);
            Log(await google.ExecuteScriptAsync("[...document.querySelectorAll('button')].filter(d=>d.offsetWidth&&d.ariaLabel==='Parar').map(d=>d.getBoundingClientRect())"));
            await Task.Delay(10500);
            Log(await google.ExecuteScriptAsync("[document.body.innerText.slice(-450),document.querySelectorAll('.Zkbeff').length,document.querySelectorAll('mark').length,document.querySelectorAll('.codex-sources a').length,document.documentElement.scrollWidth-innerWidth]"));
            Log(await google.ExecuteScriptAsync(@"(()=>{
                const e=[...document.querySelectorAll('.Zkbeff')].at(-1);
                if(!e)return false;
                const targets=[...e.querySelectorAll('mark,.jAOkJc,a:not(.codex-sources a),strong')];
                return [targets.length,targets.every(t=>!t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))),e.querySelectorAll('.codex-sources').length];
            })()"));
            foreach(int width in new[]{510,380,300}){
                ai.Width=width;
                await Task.Delay(550);
                Log(await google.ExecuteScriptAsync(@"(()=>{
                    const e=[...document.querySelectorAll('.Zkbeff')].at(-1);
                    return [innerWidth,e?.getBoundingClientRect().x,e?.offsetWidth,document.documentElement.scrollWidth,document.querySelector('.UAbVe')?.offsetHeight];
                })()"));
                using(var img=File.Create("v"+i+"-"+width+".png"))await google.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
            }
        }
        await wiki;
        Log(await google.ExecuteScriptAsync(@"(()=>{
            const a=[...document.querySelectorAll('.codex-sources a')].at(-1);
            if(a){a.click();return a.textContent}
        })()"));
        await Task.Delay(3000);
        Log(core.Source);
        await google.ExecuteScriptAsync("(()=>{const t=document.querySelector('textarea.ITIRGe');t.value='E no inverno?';t.dispatchEvent(new Event('input',{bubbles:true}));t.focus()})()");
        await Task.Delay(800);
        using(var img=File.Create("draft.png"))await google.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
        Log("Fim");
    }
}
#endif

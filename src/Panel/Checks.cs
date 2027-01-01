using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

partial class PanelWiki
{
    async Task RunChecks(){
        test=false;
        const string log="check.txt";
        File.WriteAllText(log,"");
        void Check(string description,bool ok){
            File.AppendAllText(log,(ok?"OK ":"FAIL ")+description+Environment.NewLine);
            if(!ok) Environment.ExitCode=2;
        }
        try{
            Check("fallback",Language.Resolve("xx-Mod")=="en" && Language.Resolve(null)=="en");
            Check("regions",Language.Resolve("PT_br")=="pt" && Language.Resolve("zh-CN")=="zh");
            if(Environment.GetCommandLineArgs().Length==4 && (Environment.GetCommandLineArgs()[3]=="progress" || Environment.GetCommandLineArgs()[3]=="diary")){
                var coreTest=web.CoreWebView2;
                progress=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,@"..\..\..\..\..\tests\progress-test.json"));
                RefreshProgress();
                await Task.Delay(250);
                if(Environment.GetCommandLineArgs()[3]=="diary"){await CheckDiary(Check);return;}
                Check("banner",await coreTest.ExecuteScriptAsync("!!document.querySelector('.banner')")=="true");
                using(var img=File.Create("banner.png"))await coreTest.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
                Check("missing",await coreTest.ExecuteScriptAsync("document.querySelector('.banner').click();document.querySelectorAll('#perfection details').length===10")=="true");
                Check("all",await coreTest.ExecuteScriptAsync("document.querySelector('#perfection input').click();document.querySelectorAll('#perfection details').length===11")=="true");
                Check("guild",await coreTest.ExecuteScriptAsync("document.querySelectorAll('#perfection summary')[3].click();document.querySelector('#perfection details[open]').textContent.includes('124/150')")=="true");
                await Task.Delay(250);
                using(var img=File.Create("tracker.png"))await coreTest.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
                Check("refresh",await coreTest.ExecuteScriptAsync("updatePerfection({score:1,goals:[],waivers:0});document.querySelector('.pair').innerText.includes('100%')")=="true");
                Check("back",await coreTest.ExecuteScriptAsync("document.querySelector('.tools button').click();document.querySelector('.banner').innerText.includes('100%')")=="true");
                return;
            }
            if(Language.Code!="pt"){
                var browser=web.CoreWebView2;
                Check("home",await browser.ExecuteScriptAsync("document.querySelectorAll('nav a').length===6 && [...document.querySelectorAll('nav a')].every(a=>a.href.startsWith('"+origin+"'))")=="true");
                using(var img=File.Create("home.png"))await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
                lookup=Language.T(21);
                OpenTarget();
                for(int i=0;i<50;i++){
                    await Task.Delay(200);
                    if(await browser.ExecuteScriptAsync("!!document.querySelector('#codex')")=="true")break;
                }
                Check("article "+browser.Source,browser.Source.StartsWith(origin) && await browser.ExecuteScriptAsync("!!document.querySelector('#codex') && !!document.querySelector('#mw-content-text')")=="true");
                using(var img=File.Create("target.png"))await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
                return;
            }
            Check("accent and plural normalization",guide.Fix("  LENDARIOS ")=="Peixes lendários" && guide.Fix("abobora")=="Abóbora");
            Check("aliases and hyphenation",guide.Fix(" PEIXE   GELO ")=="Peixe-gelo" &&
                guide.Fix("caverna caveira")=="Caverna da Caveira" && guide.Fix("ancient fruit")=="Fruta Antiga");
            Check("unknown term",guide.Fix("Coisa de Mod")=="Coisa de Mod");
            Check("article filter",Guide.Article("https://example.org/Pesca")==null && Guide.Article(origin+"Pesca?q=x")==null);
#if LIVE_CHECKS
            if(Environment.GetEnvironmentVariable("OWL_PLAN_TEST")=="1"){await ProbeOwl();return;}
#endif
            if(File.Exists("test-links.flag")){
                Check("bundled font",Font.Name=="Jersey 10");
                var browser=web.CoreWebView2;
                for(int i=0;i<250 && (ai.CoreWebView2==null || await ai.CoreWebView2.ExecuteScriptAsync("!!window.codexAsk && document.readyState==='complete' && !!document.body")!="true");i++)await Task.Delay(100);
                await Task.Delay(2000);
                await ai.CoreWebView2.ExecuteScriptAsync(@"(()=>{
                    const box=document.createElement('div');
                    box.innerHTML='<div role=button><svg></svg><span>Atualizações</span></div><p>Atualizações</p><button>Buscar</button>';
                    document.body.append(box);
                    window.codexBox=box;
                })()");
                Check("updates button only",await ai.CoreWebView2.ExecuteScriptAsync(@"(()=>{
                    const box=window.codexBox;
                    const ok=[...box.children].map(x=>getComputedStyle(x).display==='none').join()==='true,false,false';
                    box.remove();
                    return ok;
                })()")=="true");
                foreach(var name in new[]{"Cama","Mobília","Casa da Fazenda"}){
                    var watch=System.Diagnostics.Stopwatch.StartNew();
                    await ai.CoreWebView2.ExecuteScriptAsync("(()=>{const a=document.createElement('a');a.href='"+origin+"mediawiki/index.php?search='+encodeURIComponent('"+name+"')+'&go=Go';const nav=document.createElement('nav');nav.className='codex-sources';nav.append(a);document.body.append(nav);a.click();nav.remove()})()");
                    for(int i=0;i<100;i++){
                        await Task.Delay(100);
                        if(await browser.ExecuteScriptAsync("decodeURIComponent(location.pathname).replaceAll('_',' ')==='/"+name+"' && !!document.querySelector('#codex') && getComputedStyle(document.documentElement).opacity==='1'")=="true")break;
                    }
                    Check(name+" "+watch.ElapsedMilliseconds+"ms "+browser.Source,await browser.ExecuteScriptAsync("!!document.querySelector('#codex') && [...document.fonts].some(f=>f.family==='ValeLocal' && f.status==='loaded') && getComputedStyle(document.querySelector('#content')).fontFamily.includes('ValeLocal') && decodeURIComponent(location.pathname).replaceAll('_',' ')==='/"+name+"'")=="true");
                    using(var img=File.Create("links.png"))await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
                }
                File.AppendAllText(log,"Done");
                return;
            }
            for(int i=0;i<60;i++){
                if(ai.CoreWebView2!=null && await ai.CoreWebView2.ExecuteScriptAsync("!!window.codexAsk && !![...document.querySelectorAll('textarea')].find(t=>t.offsetWidth)")=="true")break;
                await Task.Delay(150);
            }
#if LIVE_CHECKS
            if(Environment.GetEnvironmentVariable("VALE_LIVE")=="1"){await LiveCheck();return;}
#endif
            var google=ai.CoreWebView2;
            var core=web.CoreWebView2;
            Check("home",await core.ExecuteScriptAsync("document.querySelectorAll('nav a').length")=="6");
            using(var img=File.Create("home.png"))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
            var sample=Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes("Abóbora (item)"));
            var draft=await google.ExecuteScriptAsync("(()=>{const t=[...document.querySelectorAll('textarea')].find(t=>t.offsetWidth); t.value='draft';const ok=window.codexAsk('"+sample+"')===false&&t.value==='draft';t.value='';window.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();window.sent=t.value;},{capture:true,once:true});window.codexAsk('"+sample+"');return ok;})()");
            Check("draft",draft=="true");
            string sent="null";
            for(int i=0;i<40 && sent=="null";i++){
                await Task.Delay(200);
                sent=await google.ExecuteScriptAsync("(()=>{const ok=window.codexAsk('"+sample+"');return ok===true ? window.sent?.includes('Abóbora (item)') && window.sent.includes('Stardew Valley') : ok})()");
            }
            Check("intercepted contextual request",sent=="true");
            Check("keyboard and mouse protection",await google.ExecuteScriptAsync(@"(()=>{
                const box=document.createElement('div');
                box.className='Zkbeff';
                box.innerHTML='<mark><strong>Peixe</strong></mark><span role=button>Fonte</span><div role=dialog aria-label=""Links relacionados"">Fontes</div>';
                document.body.append(box);
                const click=new MouseEvent('click',{bubbles:true,cancelable:true});
                const enter=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});
                const ok=!box.querySelector('strong').dispatchEvent(click) && !box.querySelector('span').dispatchEvent(enter)
                    && !box.querySelector('div').offsetWidth;
                box.remove();
                return ok;
            })()")=="true");
            await google.ExecuteScriptAsync("window.codexTest=123");
            Hide();Show();
            await google.ExecuteScriptAsync("(()=>{let a=document.createElement('a');a.href='https://www.google.com/url?q=https%3A%2F%2Fpt.stardewvalleywiki.com%2FPesca';a.target='_blank';const nav=document.createElement('nav');nav.className='codex-sources';nav.append(a);document.body.append(nav);a.click();nav.remove()})()");
            for(int i=0;i<100 && article!=origin+"Pesca";i++)await Task.Delay(120);
            Check("internal link "+web.Source,article==origin+"Pesca");
            Check("session",await google.ExecuteScriptAsync("window.codexTest===123 && !!document.querySelector('textarea')")=="true");
            Check("external link",await google.ExecuteScriptAsync("(()=>{let a=document.createElement('a');a.href='https://example.org/';document.body.append(a);const stopped=!a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));a.remove();return stopped})()")=="true");
            ToggleStar();
            var readback=new Guide(folder,topics);
            Check("saved favorite",readback.Starred(origin+"Pesca"));
            Home();
            await Task.Delay(550);
            Check("home shortcut",await core.ExecuteScriptAsync("document.querySelector('section a')?.textContent")=="\"Pesca\"");
            lookup="Abóbora";OpenTarget();
            for(int i=0;i<100 && article!=origin+"Ab%C3%B3bora";i++)await Task.Delay(120);
            Check("direct search "+web.Source,web.Source.AbsolutePath.StartsWith("/Ab") && article!=null);
            using(var img=File.Create("target.png"))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,img);
            Check("infobox width",await core.ExecuteScriptAsync("document.querySelector('#infoboxborder')?.offsetWidth<=406")=="true");
            query.Text="lendarios";Search();
            await Task.Delay(2000);
            Check("legendary fish",await core.ExecuteScriptAsync("location.pathname==='/Peixes' && !!document.getElementById(decodeURIComponent(location.hash.slice(1)))")=="true");
            File.AppendAllText(log,"Done");
        }catch(Exception ex){File.AppendAllText(log,ex.ToString());Environment.ExitCode=3;}
        finally{Close();}
    }
}

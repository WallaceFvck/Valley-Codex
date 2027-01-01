using System;
using System.IO;
using System.IO.MemoryMappedFiles;
using System.Text;
using System.Threading;
using Microsoft.Web.WebView2.Core;

partial class PanelWiki
{
    string diary="null", session="", processId, lastState;
    readonly string homeId=Guid.NewGuid().ToString("N");
    Action startDelivery;
    string Local(string script)=>"if(location.href==='about:blank' && window.homeId==='"+homeId+"'){"+script+"}";
    static string Decode(string value)=>"new TextDecoder().decode(Uint8Array.from(atob('"+
        Convert.ToBase64String(Encoding.UTF8.GetBytes(value))+"'),c=>c.charCodeAt(0)))";

    void SaveResult(string token,uint id,bool ok){
        if(token!=session||web.CoreWebView2?.Source!="about:blank")return;
        _=web.CoreWebView2.ExecuteScriptAsync(Local("window.diarySaved("+Decode(token)+","+id+","+(ok?"true":"false")+")"));
    }
    void ReadSaveResult(){
        try{
            using var map=MemoryMappedFile.OpenExisting("CodexDiary-"+processId,MemoryMappedFileRights.Read);
            using var reader=new BinaryReader(map.CreateViewStream(1048320,256,MemoryMappedFileAccess.Read));
            var token=reader.ReadString();var id=reader.ReadUInt32();var ok=reader.ReadBoolean();
            if(reader.ReadUInt32()==id)SaveResult(token,id,ok);
        }catch(IOException ex){System.Diagnostics.Debug.WriteLine(ex);}
    }
    void ReadLive(){
        if(!Visible||IsDisposed)return;
        try{
            using var map=MemoryMappedFile.OpenExisting("CodexLive-"+processId,MemoryMappedFileRights.Read);
            using var reader=new BinaryReader(map.CreateViewStream(0,0,MemoryMappedFileAccess.Read));
            if(reader.ReadString()!=session)return;
            var data=reader.ReadString();var goals=reader.ReadString();
            if(reader.ReadString()!=session)return;
            if(data.Length==0){status.Text="⚠ Diary • SMAPI";return;}
            diary=data;progress=goals.Length==0?"null":goals;
            if(web.CoreWebView2?.Source=="about:blank")
                _=web.CoreWebView2.ExecuteScriptAsync(Local("window.liveDiary("+diary+",'"+session+"',"+progress+");"));
        }catch(Exception ex){status.Text="⚠ "+ex.Message;}
    }

    async void DiaryMessage(object sender,CoreWebView2WebMessageReceivedEventArgs args)
    {
        if(args.Source!="about:blank" || web.CoreWebView2.Source!="about:blank" || session.Length==0)return;
        try{
            string msg=args.TryGetWebMessageAsString();
            if(msg==null || !msg.StartsWith(session+"|",StringComparison.Ordinal))return;
            string action=msg.Substring(session.Length+1);
            if(action=="refresh"){
                using var signal=EventWaitHandle.OpenExisting("CodexWiki-"+processId+"request");
                signal.Set();
            } else if(action.StartsWith("save|",StringComparison.Ordinal)){
                int end=action.IndexOf('|',5);
                if(end<6||!uint.TryParse(action.Substring(5,end-5),out var id))return;
                var json=action.Substring(end+1);
                if(json.Length>220000 || !json.StartsWith("{"))return;
                if(processId!=null){
                    using var map=MemoryMappedFile.OpenExisting("CodexDiary-"+processId,MemoryMappedFileRights.Write);
                    using(var writer=new BinaryWriter(map.CreateViewStream(0,0,MemoryMappedFileAccess.Write))){
                        writer.Write(session);
                        writer.Write(json);
                        writer.Write(session);
                        writer.Write(id);
                    }
                    using var signal=EventWaitHandle.OpenExisting("CodexWiki-"+processId+"edit");
                    signal.Set();
                }
                lastState=json;
            } else if(action.StartsWith("ask|",StringComparison.Ordinal) && action.Length<=4004){
                QueueOwl(action.Substring(4),true);
            } else if(action=="import"){
                Review(lastReply??"''");
            }
        }catch(Exception ex){
            System.Diagnostics.Debug.WriteLine(ex);
            status.Text="⚠ "+Language.T(3)+" • Diary";
        }
    }
}

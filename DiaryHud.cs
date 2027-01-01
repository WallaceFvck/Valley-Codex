using System;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using StardewValley;
using StardewModdingAPI;

internal sealed partial class Diary
{
    Chore[] pins=Array.Empty<Chore>();
    string[] labels=Array.Empty<string>();
    string caption="";
    int flash,completed,lastHudDay=-1;
    internal bool HasPins => pins.Length>0;
    Rectangle handle,area;

    void RebuildHud()
    {
        lastHudDay=Today;
        pins=State.HudPins(Today);
        completed=pins.Count(t=>t.done);
        caption=(Pt?"Diário":"Diary")+"   "+completed+"/"+pins.Length;
        labels=pins.Select(t=>{
            string count=!t.done && t.kind!="" && t.goal>1?"  "+Math.Min(t.value,t.goal)+"/"+t.goal:"";
            string text=t.title.Replace('\n',' ').Replace('\r',' ');
            // Keep the action readable on the HUD. The tooltip retains the full task.
            int detail=text.IndexOf(" • ",StringComparison.Ordinal);
            if(detail>0 && t.kind is "slot" or "perfect" && Game1.smallFont.MeasureString(text+count).X>320)
                text=text[..detail];
            text=text.Replace(" • "," - ").Replace('×','x');
            if(count.Length>0)text=System.Text.RegularExpressions.Regex.Replace(text,@"\b"+t.goal+@"\b\s*","");
            if(count.Length>0 && Game1.smallFont.MeasureString(text+count).X>320){
                if(t.kind=="mine")text=Pt?"Andar das minas":"Mine floor";
                else if(t.kind=="item" && ItemRegistry.GetData(t.key) is {} item)text=item.DisplayName;
                else if(t.kind=="money")text=Pt?"Saldo":"Balance";
            }
            int n=text.Length;
            while(n>1 && Game1.smallFont.MeasureString((n==text.Length?text:text[..n]+"...")+count).X>320)n--;
            return (n==text.Length?text:text[..n]+"...")+count;
        }).ToArray();
    }

    internal bool Click(Point point,bool right,out bool openDiary)
    {
        openDiary=false;
        if(!HasPins || State.hud==0 || !area.Contains(point) || !Context.IsPlayerFree || !Game1.displayHUD)return false;
        if(handle.Contains(point)){
            if(Game1.uiViewport.Width<405 || handle.Width>48 && point.X<handle.X+46){ openDiary=true;return true; }
            State.hud=State.hud==1?2:1;
            handle=area=Rectangle.Empty;
        }else{
            int index=(point.Y-area.Y-46)/28;
            if(point.Y<area.Y+46 || index>=pins.Length)return true;
            var t=pins[index];
            if(right){
                if(t.done)return true;
                t.day=Today+1;
            }else{
                t.done=!t.done;
                t.finished=t.done?Today:0;
                t.manual=!t.done && t.kind!="";
                flash=45;
            }
            RebuildHud();
        }
        dirty=true;
        Save();
        return true;
    }

    internal void Draw(SpriteBatch b,Texture2D owl)
    {
        handle=area=Rectangle.Empty;
        if(!Ready || pins.Length==0 || State.hud==0 || !Context.IsPlayerFree || !Game1.displayHUD ||
            Game1.eventUp || Game1.currentMinigame!=null || Game1.fadeToBlack || Game1.dialogueUp)return;
        bool mini=State.hud==2 || Game1.uiViewport.Width<405;
        int w=mini?48:368,h=mini?48:56+pins.Length*28;
        int x=State.corner%2==0?14:Game1.uiViewport.Width-w-14;
        int y=State.corner<2?(State.corner==1?280:18):Game1.uiViewport.Height-h-100;
        y=Math.Clamp(y,8,Math.Max(8,Game1.uiViewport.Height-h-8));
        handle=new Rectangle(x,y,w,mini?h:44);
        area=new Rectangle(x,y,w,h);
        var mouse=new Point(Game1.getMouseX(true),Game1.getMouseY(true));
        bool hover=area.Contains(mouse);
        float opacity=State.alpha/100f;
        var ink=new Color(98,47,26);
        var green=new Color(61,112,45);
        void Box(int dx,int dy,int width,int height,Color color){
            b.Draw(Game1.staminaRect,new Rectangle(x+dx,y+dy,width,height),color*opacity);
        }
        void Label(string s,int dx,int dy,Color color,float scale){
            b.DrawString(Game1.smallFont,s,new Vector2(x+dx,y+dy),color*opacity,0,Vector2.Zero,scale,SpriteEffects.None,1);
        }
        Box(2,4,w,h,Color.Black*.35f);
        Box(0,0,w,h,ink);
        Box(3,3,w-6,h-6,new Color(228,144,59));
        Box(6,6,w-12,h-12,new Color(255,234,178));
        int pulse=flash>0?(int)(3*Math.Sin(flash--*.16)):0;
        b.Draw(owl,new Rectangle(x+8,y+8+pulse,32,32),Color.White*opacity);
        if(mini){
            if(hover)StardewValley.Menus.IClickableMenu.drawHoverText(b,Game1.uiViewport.Width<405?(Pt?"Abrir Diário":"Open diary"):(Pt?"Expandir diário":"Expand diary"),Game1.smallFont);
            return;
        }
        Label(caption,47,9,ink,1);
        Box(w-36,10,24,22,ink);
        Box(w-34,12,20,18,new Color(255,202,108));
        Box(w-30,20,12,3,ink);
        Box(48,36,w-68,5,new Color(196,144,84));
        Box(48,36,(w-68)*completed/pins.Length,5,green);
        for(int i=0;i<pins.Length;i++){
            int top=50+28*i;
            bool done=pins[i].done;
            if(hover && mouse.Y>=y+top-4 && mouse.Y<y+top+24)
                Box(7,top-4,w-14,28,new Color(255,250,218));
            Box(13,top+4,14,14,done?green:ink);
            Box(15,top+6,10,10,done?new Color(145,195,76):new Color(255,248,206));
            if(done){Box(16,top+10,3,3,green);Box(19,top+13,3,3,green);Box(22,top+7,3,6,green);}
            Label(labels[i],34,top,done?green:ink,1f);
        }
        if(hover){
            string tip=handle.Contains(mouse)?(mouse.X<x+46?(Pt?"Abrir diário":"Open diary"):(Pt?"Recolher":"Collapse")):"";
            int row=(mouse.Y-y-46)/28;
            if(mouse.Y>=y+46 && row<pins.Length){
                var t=pins[row];
                tip=t.title.Replace(" • "," - ").Replace('×','x')+"\n"+(t.done?(t.kind!=""?(Pt?"Clique para reabrir em modo manual":"Click to reopen in manual mode"):(Pt?"Clique para reabrir":"Click to reopen")):(Pt?"Clique para concluir - Botão direito para adiar até amanhã":"Click to finish - Right-click for tomorrow"));
            }
            if(tip.Length>0)StardewValley.Menus.IClickableMenu.drawHoverText(b,Game1.parseText(tip,Game1.smallFont,380),Game1.smallFont);
        }
    }
}

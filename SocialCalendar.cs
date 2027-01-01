using System;
using System.Collections.Generic;
using System.Linq;
using StardewModdingAPI;
using StardewValley;

internal sealed partial class Diary
{
    internal IGameContentHelper Content;
    internal sealed record FriendshipEvent(string id,string npc,int points,string place);
    internal List<FriendshipEvent> EventIndex;
    // Only explicit friendship gates. Other conditions can still prevent an event.
    object SocialCalendar(){
        if(Content==null)return Array.Empty<object>();
        if(EventIndex==null){
            EventIndex=new();
            foreach(string location in Game1.locations.Select(l=>l.Name).Distinct()){
                if(!AvailableLocation(location))continue;
                string asset="Data/Events/"+location;
                try{
                    if(!Content.DoesAssetExist<Dictionary<string,string>>(Content.ParseAssetName(asset)))continue;
                    foreach(var key in Content.Load<Dictionary<string,string>>(asset).Keys){
                        var fields=key.Split('/');
                        foreach(string rule in fields.Skip(1)){
                            if(!rule.StartsWith("f ",StringComparison.Ordinal))continue;
                            var args=rule.Split(' ',StringSplitOptions.RemoveEmptyEntries);
                            for(int i=1;i+1<args.Length;i+=2)
                                if(int.TryParse(args[i+1],out int points)&&points>0)
                                    EventIndex.Add(new(fields[0],args[i],points,PlaceName(location)));
                        }
                    }
                }catch(Exception ex){GoalError?.Invoke(ex);}
            }
        }
        return EventIndex.Select(e=>new{e.npc,e.points,e.place,seen=Game1.player.eventsSeen.Contains(e.id)}).ToArray();
    }
}

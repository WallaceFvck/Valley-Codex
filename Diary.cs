using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using System.Text.Json;
using StardewModdingAPI;
using StardewValley;
using StardewValley.Extensions;
using StardewValley.ItemTypeDefinitions;
using StardewValley.TerrainFeatures;
using StardewValley.TokenizableStrings;

internal sealed class Chore
{
    public string id {get;set;}
    public string title {get;set;}
    public string project {get;set;} = "";
    public string hint {get;set;} = "";
    public int day {get;set;}
    public int repeat {get;set;}
    public bool pin {get;set;}
    public bool manual {get;set;}
    public bool done {get;set;}
    public int finished {get;set;}
    public string kind {get;set;} = "";
    public string key {get;set;} = "";
    public int goal {get;set;} = 1;
    public int start {get;set;} = -1;
    public int value {get;set;}
}

internal sealed record StockHold(string key,int qty,int quality,string reason);

internal sealed class DiaryState
{
    public List<StockHold> holds {get;set;} = new();
    public List<Chore> tasks {get;set;} = new();
    public bool advancedTasks {get;set;}
    public int mode {get;set;} = 1;
    public int pinLimit {get;set;} = 5;
    public int hud {get;set;} = 1;
    public int alpha {get;set;} = 95;
    public int corner {get;set;}
    public bool morning {get;set;}
    public bool night {get;set;}
    public Dictionary<string,string> preferences {get;set;} = new();
    public bool notify {get;set;} = true;

    public static DiaryState Parse(string json)
    {
        var state=JsonSerializer.Deserialize<DiaryState>(json);
        if(state?.tasks==null || state.tasks.Count>300 ||
            state.tasks.Any(x=>x==null || string.IsNullOrWhiteSpace(x.title) || x.title.Length>320 ||
            x.hint==null || x.hint.Length>300 || x.project==null || x.project.Length>80 || x.key==null || x.key.Length>512 ||
            x.kind==null || x.goal<1 || x.day<0 || x.day>10000000 || x.repeat is not (0 or 1 or 7)))
            throw new InvalidDataException("Invalid diary");
        state.preferences??=new();
        state.holds??=new();
        if(state.holds.Count>200 || state.holds.Any(h=>h==null||string.IsNullOrWhiteSpace(h.key)||h.key.Length>512||
            h.qty<1||h.qty>999999999||h.quality is not (0 or 1 or 2 or 4)||h.reason==null||h.reason.Length>80))
            throw new InvalidDataException("Invalid reservations");
        state.pinLimit=Math.Clamp(state.pinLimit,1,10);
        state.alpha=Math.Clamp(state.alpha,40,100);
        state.hud=Math.Clamp(state.hud,0,2);
        state.corner=Math.Clamp(state.corner,0,3);
        state.mode=Math.Clamp(state.mode,0,2);
        return state;
    }

    // Scheduled stars stay in the diary. When dates overlap, show today's
    // pending tasks first and bring waiting stars in as slots open.
    public Chore[] HudPins(int today) => tasks
        .Where(t=>t.pin && t.day<=today && (!t.done || t.finished==today))
        .OrderBy(t=>t.done).ThenByDescending(t=>t.day).Take(pinLimit).ToArray();

    public bool Advance(int today)
    {
        bool changed=false;
        foreach(var t in tasks){
            if(t.repeat==0 || today-t.day<t.repeat)continue;
            t.day+=(today-t.day)/t.repeat*t.repeat;
            t.start=-1; t.value=0; t.finished=0; t.done=t.manual=false;
            changed=true;
        }
        return changed;
    }
}

internal sealed partial class Diary
{
    internal DiaryState State = new();
    internal string Owner => Game1.uniqueIDForThisGame+"-"+Game1.player.UniqueMultiplayerID;
    internal static int Today => Game1.Date.TotalDays;
    string path;
    bool dirty;
    internal bool Ready => path!=null;
    internal bool HasAuto => State.tasks.Any(t=>!t.manual && !t.done && t.day<=Today && t.kind!="");
    internal bool HasPerfection => State.tasks.Any(t=>!t.manual && !t.done && t.day<=Today && t.kind=="perfect");

    internal void Load()
    {
        var file=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "ValleyCodex","Diaries",Owner+".json");
        State=Recover(file,DiaryState.Parse,()=>new DiaryState());
        path=file;
        RebuildHud();
    }

    internal void Save()
    {
        if(!Ready || !dirty)return;
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string tmp=path+".tmp";
        File.WriteAllText(tmp,JsonSerializer.Serialize(State));
        Commit(tmp,path);
        dirty=false;
    }

    internal void Replace(string json)
    {
        var previous=State;
        bool wasDirty=dirty;
        try{
            State=DiaryState.Parse(json);
            dirty=true;
            RebuildHud();
            Save();
        }catch{
            State=previous;
            dirty=wasDirty;
            RebuildHud();
            throw;
        }
    }

    static int CookedCount(Farmer farmer,string key){
        if(!CraftingRecipe.cookingRecipes.TryGetValue(key,out string raw))return -1;
        string id=raw.Split('/').ElementAtOrDefault(2)?.Split(' ',StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
        return id==null?-1:farmer.recipesCooked.TryGetValue(id,out int count)?count:0;
    }

    static int Count(string kind,string key)
    {
        var f=Game1.player;
        return kind switch {
            "species" => f.fishCaught.TryGetValue(key,out var fish) && fish.Length>0?fish[0]:0,
            "fish" => (int)f.stats.FishCaught,
            "kills" => (int)f.stats.MonstersKilled,
            "forage" => (int)f.stats.ItemsForaged,
            "plant" => (int)f.stats.SeedsSown,
            "money" => f.Money,
            "museum" => StardewValley.Locations.LibraryMuseum.HasDonatedArtifact(key)?1:0,
            "slot" => BundleSlot(key),
            "bundle" => Donations(key),
            "mine" => f.deepestMineLevel,
            "gift" => f.friendshipData.TryGetValue(key,out var rel)?rel.GiftsToday:0,
            "hearts" => f.getFriendshipHeartLevelForNPC(key),
            "item" => f.Items.Where(i=>i?.QualifiedItemId==key).Sum(i=>i.Stack),
            "cook" => CookedCount(f,key),
            "craft" => f.craftingRecipes.TryGetValue(key,out var n)?n:0,
            "building" => Game1.IsBuildingConstructed(key)?1:0,
            "construction" => Game1.getFarm().buildings.Count(b=>b.buildingType.Value==key&&!b.isUnderConstruction()),
            _ => -1
        };
    }

    internal void Update(List<Perfection.Goal> goals=null,bool silent=false)
    {
        if(!Ready)return;
        int today=Today;
        bool redraw=State.Advance(today);
        dirty|=redraw;
        redraw|=today!=lastHudDay;
        foreach(var t in State.tasks){
            if(t.manual || t.done || t.day>today || t.kind=="")continue;
            int current;
            if(t.kind=="perfect"){
                if(goals==null)continue;
                var keys=t.key.Split('|',2);
                var goal=goals.FirstOrDefault(x=>x.id==keys[0]);
                if(goal==null)continue;
                current=keys.Length==1?goal.current:goal.entries.FirstOrDefault(x=>(x.key??x.name)==keys[1])?.current??-1;
            }else current=Count(t.kind,t.key);
            if(current<0)continue;
            if(t.kind is "fish" or "species" or "kills" or "forage" or "plant" or "craft" or "cook"){
                if(t.start<0 || t.start>current){t.start=current;dirty=true;}
                current-=t.start;
            }
            if(current!=t.value){t.value=current;redraw=true;}
            if(current<t.goal)continue;
            t.done=true;t.finished=today;dirty=redraw=true;
            if(!silent && State.notify){
                flash=100;
                Game1.addHUDMessage(new HUDMessage((Pt?"Concluído: ":"Done: ")+t.title));
            }
        }
        if(redraw)RebuildHud();
        Save();
    }

    static int Donations(string key)
    {
        if(!int.TryParse(key,out int index) || !Game1.netWorldState.Value.Bundles.TryGetValue(index,out var slots))return -1;
        return slots.Count(slot=>slot);
    }

    object Bundles()
    {
        var result=new List<object>();
        if(Game1.MasterPlayer.hasCompletedCommunityCenter() || Joja)return result;
        foreach(var pair in Game1.netWorldState.Value.BundleData){
            int area=StardewValley.Locations.CommunityCenter.getAreaNumberFromName(pair.Key.Split('/')[0]);
            if(area==6)continue;
            var key=pair.Key.Split('/').Last();
            var fields=pair.Value.Split('/');
            if(fields.Length<3)continue;
            int value=Donations(key);
            var parts=fields[2].Split(' ',StringSplitOptions.RemoveEmptyEntries);
            int goal=fields.Length>4 && int.TryParse(fields[4],out int needed) && needed>0?needed:parts.Length/3;
            if(value<0 || goal<=value)continue;
            var slots=Game1.netWorldState.Value.Bundles[int.Parse(key)];
            var choices=new List<object>();
            var missing=new List<string>();
            int ready=0;
            for(int i=0;i+2<parts.Length && i/3<slots.Length;i+=3){
                if(slots[i/3] || !int.TryParse(parts[i+1],out int count) || !int.TryParse(parts[i+2],out int quality))continue;
                if(parts[i]=="-1"){
                    choices.Add(new{index=i/3,id="gold",count,quality,name=count+"g"});
                    missing.Add(count+"g");
                    if(Game1.player.Money>=count)ready++;
                }else{
                    var item=ItemRegistry.GetData(parts[i]);
                    if(item==null)continue;
                    choices.Add(new{index=i/3,id=item.QualifiedItemId,count,quality,name=item.DisplayName});
                    bool held=Game1.player.Items.Where(x=>x?.QualifiedItemId==item.QualifiedItemId && x.Quality>=quality).Sum(x=>x.Stack)>=count;
                    if(held)ready++;
                    missing.Add((held?"✓ ":"")+(count>1?count+" × ":"")+item.DisplayName+(quality>0?" ★":""));
                }
            }
            string name=fields.Length>=7 && fields[^1].Length>0?fields[^1]:fields[0];
            result.Add(new{key,value,goal,name,missing,ready,area,choices});
        }
        return result;
    }
    object FishWindows()
    {
        var output=new Dictionary<string,object>();
        foreach(var fish in DataLoader.Fish(Game1.content)){
            var fields=fish.Value.Split('/');
            if(fields.Length<8 || fields[1]=="trap")continue;
            var id="(O)"+fish.Key;
            var name=ItemRegistry.GetData(id)?.DisplayName;
            if(name==null)continue;
            // The fish data can say "all seasons" even when every location imposes a season.
            var allowed=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var regions=new HashSet<string>();
            var here=new List<string>();
            var later=new List<string>();
            foreach(var pair in Game1.locationData){
                if(pair.Value.Fish==null || !AvailableLocation(pair.Key))continue;
                foreach(var row in pair.Value.Fish){
                    if(row.ItemId!=id && row.ItemId!=fish.Key)continue;
                    var seasons=new HashSet<string>(fields[6].Split(' ',StringSplitOptions.RemoveEmptyEntries),StringComparer.OrdinalIgnoreCase);
                    if(row.Season.HasValue)seasons.IntersectWith(new[]{row.Season.Value.ToString()});
                    foreach(var part in (row.Condition??"").Split(',')){
                        var words=part.Trim().Split(' ',StringSplitOptions.RemoveEmptyEntries);
                        if(words.Length>=3 && words[0]=="LOCATION_SEASON" && words[1]=="Here")
                            seasons.IntersectWith(words.Skip(2));
                    }
                    if(seasons.Count==0)continue;
                    allowed.UnionWith(seasons);
                    if(seasons.Contains(Game1.currentSeason))regions.Add(pair.Key);
                    (seasons.Contains(Game1.currentSeason)?here:later).Add(PlaceName(pair.Key));
                }
            }
            var places=(here.Count>0?here:later).Distinct().Take(3).ToArray();
            output[name]=new{id,regions,caught=Game1.player.fishCaught.ContainsKey(id),times=fields[5],seasons=allowed.Count>0?string.Join(" ",allowed).ToLowerInvariant():fields[6],weather=fields[7],places};
        }
        return output;
    }
    internal Action<Exception> GoalError;
    internal bool Pt;
    string SafeName(string key){
        try{return new CraftingRecipe(key,false).DisplayName;}
        catch(Exception ex){GoalError?.Invoke(ex);return key;}
    }
    internal string ContextData()
    {
        var f=Game1.player;
        var farm=Game1.getFarm();
        int ripe=0,dry=0,machines=0;
        foreach(var tile in farm.terrainFeatures.Values){
            if(tile is not HoeDirt soil || soil.crop==null || soil.crop.dead.Value)continue;
            if(soil.readyForHarvest())ripe++;
            else if(soil.state.Value==0 && soil.needsWatering())dry++;
        }
        void Scan(GameLocation location){
            foreach(var obj in location.Objects.Values)
                if(obj.readyForHarvest.Value && obj.heldObject.Value!=null)machines++;
        }
        Scan(farm);
        foreach(var b in farm.buildings)if(b.GetIndoors() is GameLocation inside)Scan(inside);
        var birthday=Utility.getTodaysBirthdayNPC();
        var vendors=new[]{("Pierre","SeedShop"),("Clint","Blacksmith"),("Robin","ScienceHouse"),("Marnie","AnimalShop"),("Willy","FishShop")};
        var stores=vendors.Where(pair=>Game1.getCharacterFromName(pair.Item1)?.currentLocation?.Name==pair.Item2)
            .Select(pair=>pair.Item1).ToArray();
        var people=Game1.characterData.Where(p=>p.Value.PerfectionScore || f.friendshipData.ContainsKey(p.Key))
            .Select(p=>new {id=p.Key,name=string.IsNullOrWhiteSpace(p.Value.DisplayName)?p.Key:TokenParser.ParseText(p.Value.DisplayName),
                gift=Count("gift",p.Key),hearts=Count("hearts",p.Key)});
        var items=ItemRegistry.GetObjectTypeDefinition().GetAllData()
            .Where(o=>!string.IsNullOrEmpty(o.DisplayName))
            .OrderByDescending(o=>o.ItemId is "388" or "390")
            .DistinctBy(o=>o.DisplayName)
            .Select(o=>new[]{o.QualifiedItemId,o.DisplayName});
        var recipes=CraftingRecipe.craftingRecipes.Keys.Select(k=>new[]{k,SafeName(k)});
        var buildings=Game1.buildingData.Select(b=>new[]{b.Key,TokenParser.ParseText(b.Value.Name)});
        var quests=f.questLog.Where(q=>!q.completed.Value && !q.destroy.Value).Select(q=>new{title=q.questTitle,days=q.daysLeft.Value}).OrderBy(q=>q.days>0?q.days:int.MaxValue).Take(20);
        object goals=null;
        try{goals=FarmGoals();}
        catch(Exception ex){GoalError?.Invoke(ex);}
        object operations=null;
        try{operations=Operations();machines=readyMachines;}
        catch(Exception ex){GoalError?.Invoke(ex);}
        return JsonSerializer.Serialize(new{
            readAt=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),operations,owner=Owner,farmName=f.farmName.Value,today=Today,date=Game1.dayOfMonth+" "+Game1.CurrentSeasonDisplayName+" • "+Game1.year,day=Game1.dayOfMonth,season=Game1.currentSeason,
            events=SocialCalendar(),festivals=Enumerable.Range(1,7).Select(i=>Today+i)
                .Where(d=>Utility.isFestivalDay(d%28+1,(Season)(d/28%4))),
            tomorrow=Game1.weatherForTomorrow,time=Game1.timeOfDay,rain=Game1.isRaining,snow=Game1.isSnowing,luck=f.DailyLuck,money=f.Money,
            hasRod=f.Items.Any(item=>item is StardewValley.Tools.FishingRod),mine=f.deepestMineLevel,festival=Utility.isFestivalDay(),passive=Utility.IsPassiveFestivalDay(),
            goals,stores,bundles=Bundles(),windows=FishWindows(),birthday=birthday?.Name,ripe,dry,machines,people,items,recipes,buildings,quests,
            bag=f.Items.Where(i=>i!=null).Select(i=>new{i.DisplayName,i.Stack}),state=State
        });
    }
}

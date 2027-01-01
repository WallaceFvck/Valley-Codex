using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Text.Json;
using StardewValley;
using StardewValley.Objects;
using SObject=StardewValley.Object;

internal sealed partial class Diary
{
    static void Commit(string tmp,string file){
        if(File.Exists(file))File.Replace(tmp,file,file+".bak");
        else File.Move(tmp,file);
    }
    internal T Recover<T>(string file,Func<string,T> parse,Func<T> empty){
        foreach(var candidate in new[]{file,file+".bak",file+".tmp"}){
            if(!File.Exists(candidate))continue;
            try{
                var result=parse(File.ReadAllText(candidate));
                if(candidate!=file)File.Copy(candidate,file);
                return result;
            }catch(Exception ex) when(ex is JsonException or InvalidDataException){
                File.Move(candidate,candidate+".broken-"+Guid.NewGuid().ToString("N"));
                GoalError?.Invoke(ex);
            }
        }
        return empty();
    }
    static List<CashDay> ParseAccounts(string raw){
        var days=JsonSerializer.Deserialize<List<CashDay>>(raw);
        if(days==null||days.Any(d=>d==null||d.day<0||d.income<0||d.spent<0||
            d.balance-(long)d.opening!=d.income-d.spent))throw new InvalidDataException("Invalid account history");
        return days;
    }
    void RecordDay(){
        var f=Game1.player;
        var farm=Game1.getFarm();
        current.friendships=f.friendshipData.Pairs.ToDictionary(p=>p.Key,p=>p.Value.Points);
        current.buildings=farm.buildings.Count(b=>!b.isUnderConstruction());
        current.bundles=Game1.netWorldState.Value.Bundles.Pairs.Count(p=>p.Value.All(x=>x));
        current.shipped=f.stats.CropsShipped;
        current.livestock=new();
        current.idle=0;current.machines=0;current.inventory=0;
        var seen=new HashSet<Chest>();
        void Add(Item i){
            if(i is SObject o&&!o.bigCraftable.Value&&o.canBeShipped())
                current.inventory+=(long)o.Stack*o.sellToStorePrice(f.UniqueMultiplayerID);
        }
        void Box(Chest chest){
            if(chest!=null&&seen.Add(chest))foreach(var i in chest.GetItemsForPlayer(f.UniqueMultiplayerID))Add(i);
        }
        foreach(var i in f.Items)Add(i);
        foreach(var l in farm.buildings.Select(b=>b.GetIndoors()).Prepend(farm).Concat(Game1.locations).Distinct()){
            if(l==null||l.IsGreenhouse&&!farm.greenhouseUnlocked.Value||l.Name=="Cellar"&&f.HouseUpgradeLevel<3||!AvailableLocation(l.Name))continue;
            if(l is StardewValley.Locations.FarmHouse or StardewValley.Locations.IslandFarmHouse)Box(l.GetFridge(false));
            foreach(var o in l.Objects.Values){
                if(o is Chest chest&&chest.playerChest.Value)Box(chest);
                else if(o.bigCraftable.Value&&o.GetMachineData()!=null&&(l==farm||l is AnimalHouse||l.IsGreenhouse||l.Name is "FarmHouse" or "IslandWest" or "IslandFarmHouse" or "Cellar"||farm.buildings.Any(b=>b.GetIndoors()==l))){
                    current.machines++;
                    if(o.heldObject.Value==null&&o.MinutesUntilReady<=0)current.idle++;
                }
            }
            foreach(var a in l.animals.Values)current.livestock[a.myID.Value.ToString()]=new[]{
                (int)a.friendshipTowardFarmer.Value,string.IsNullOrEmpty(a.currentProduce.Value)?0:1,(int)a.produceQuality.Value};
        }
    }
}

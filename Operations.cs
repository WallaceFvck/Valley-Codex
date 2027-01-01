using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using StardewValley;
using StardewValley.Objects;
using StardewValley.TokenizableStrings;
using SObject=StardewValley.Object;

internal sealed partial class Diary
{
    internal sealed class CashDay
    {
        public int day {get;set;}
        public int opening {get;set;}
        public int balance {get;set;}
        public long income {get;set;}
        public long spent {get;set;}
        public long shopIn {get;set;}
        public long shopOut {get;set;}
        public long builderOut {get;set;}
        public uint[] production {get;set;}
        public uint[] baseline {get;set;}
        public long overnight {get;set;}
        public long? inventory {get;set;}
        public int? idle {get;set;}
        public int machines {get;set;}
        public int buildings {get;set;}
        public int bundles {get;set;}
        public uint shipped {get;set;}
        public Dictionary<string,int> friendships {get;set;}
        public Dictionary<string,int[]> livestock {get;set;}
        public bool closed {get;set;}
        public void Observe(int amount)
        {
            long delta=(long)amount-balance;
            if(delta>=0)income+=delta;else spent-=delta;
            balance=amount;
        }
    }
    List<CashDay> accounts=new();
    CashDay current;
    string AccountsPath=>Path.ChangeExtension(path,"cash.json");
    void WriteAccounts()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string tmp=AccountsPath+".tmp";
        File.WriteAllText(tmp,JsonSerializer.Serialize(accounts));
        Commit(tmp,AccountsPath);
    }
    static uint[] ProductionCounters(){
        var s=Game1.player.stats;
        return new[]{s.CowMilkProduced,s.GoatMilkProduced,s.ChickenEggsLayed,s.DuckEggsLayed,s.SheepWoolProduced,
            s.RabbitWoolProduced,s.TrufflesFound,s.BeveragesMade,s.PreservesMade,s.CheeseMade,s.GoatCheeseMade};
    }
    void ProductionToday(){
        if(current?.baseline!=null)current.production=ProductionCounters().Zip(current.baseline,(n,b)=>n>b?n-b:0u).ToArray();
    }
    internal void StartAccounts()
    {
        if(!Ready || current?.day==Today)return;
        if(current==null)
            accounts=Recover(AccountsPath,ParseAccounts,()=>new List<CashDay>());
        accounts.RemoveAll(x=>x==null||x.day>=Today||x.day<Today-448);
        var prior=accounts.LastOrDefault();
        int money=Game1.player.Money;
        // Reconcile overnight shipping only once, even if the next morning is reloaded.
        if(prior!=null&&!prior.closed&&prior.day==Today-1){
            prior.overnight=(long)money-prior.balance;prior.Observe(money);prior.closed=true;
            WriteAccounts();
        }
        current=new CashDay{baseline=ProductionCounters(),day=Today,opening=money,balance=money};
        accounts.Add(current);
    }
    internal void ObserveBalance()
    {
        if(current==null||current.closed)return;
        int money=Game1.player.Money;
        if(current.balance==money||current.day!=Today)return;
        long delta=(long)money-current.balance;
        if(Game1.activeClickableMenu is StardewValley.Menus.ShopMenu){
            if(delta>0)current.shopIn+=delta;else current.shopOut-=delta;
        }else if(Game1.activeClickableMenu is StardewValley.Menus.CarpenterMenu&&delta<0)current.builderOut-=delta;
        current.Observe(money);
    }
    internal void CloseAccounts()
    {
        if(current==null||current.day!=Today)return;
        ObserveBalance();try{ProductionToday();RecordDay();}finally{WriteAccounts();}
    }

    int readyMachines;
    object Operations()
    {
        ObserveBalance();ProductionToday();
        var farm=Game1.getFarm();
        var rooms=new List<object>();
        var animals=new List<object>();
        var machines=new List<object>();
        var visited=new HashSet<GameLocation>();
        var residents=new HashSet<long>();
        int trough=0;
        readyMachines=0;
        void Scan(GameLocation loc,string place)
        {
            if(loc==null||!visited.Add(loc))return;
            if(loc.IsGreenhouse&&!farm.greenhouseUnlocked.Value)return;
            bool heater=false;
            int feed=0,loose=0,grabbed=0;
            foreach(var pair in loc.Objects.Pairs){
                var obj=pair.Value;
                if(obj.QualifiedItemId=="(BC)104")heater=true;
                if(obj.QualifiedItemId=="(O)178")feed+=obj.Stack;
                if(loc is AnimalHouse && !obj.bigCraftable.Value && obj.isAnimalProduct())loose+=obj.Stack;
                if(obj.QualifiedItemId=="(BC)165" && obj.heldObject.Value is Chest box){
                    grabbed+=box.Items.Where(x=>x!=null).Sum(x=>x.Stack);continue;
                }
                if(!obj.bigCraftable.Value||obj is Chest)continue;
                var product=obj.heldObject.Value;
                bool cask=obj is Cask;
                if(obj.GetMachineData()==null&&!cask&&product==null)continue;
                if(product is Chest)continue;
                bool ready=obj.readyForHarvest.Value && product!=null;
                int minutes=Math.Max(0,obj.MinutesUntilReady);
                string state=ready?"ready":product!=null||minutes>0?"busy":"idle";
                if(ready)readyMachines++;
                machines.Add(new{region=loc.NameOrUniqueName,id=obj.QualifiedItemId,place,x=(int)pair.Key.X,y=(int)pair.Key.Y,name=obj.DisplayName,state,
                    product=product?.DisplayName,qty=product?.Stack??0,minutes,cask,
                    value=ready&&product.canBeShipped()?(long)product.sellToStorePrice(Game1.player.UniqueMultiplayerID)*product.Stack:0});
            }
            if(loc is AnimalHouse house){
                trough+=feed;
                rooms.Add(new{place,heater,feed,loose,grabbed,count=house.animalsThatLiveHere.Count,capacity=house.animalLimit.Value});
            }
            foreach(var a in loc.animals.Values){
                if(!residents.Add(a.myID.Value))continue;
                var data=a.GetAnimalData();
                string harvest=a.GetHarvestType()?.ToString();
                string produce=harvest=="HarvestWithTool"&&!string.IsNullOrWhiteSpace(a.currentProduce.Value)
                    ?ItemRegistry.GetData(ObjectId(a.currentProduce.Value))?.DisplayName:null;
                var home=a.home;
                animals.Add(new{id=a.myID.Value.ToString(),region=loc.NameOrUniqueName,x=a.TilePoint.X,y=a.TilePoint.Y,quality=a.produceQuality.Value,name=a.displayName,type=a.displayType,place,home=home==null?place:BuildingLabel(home),
                    baby=a.isBaby(),pet=a.wasPet.Value,auto=a.wasAutoPet.Value,fullness=(int)a.fullness.Value,
                    friendship=a.friendshipTowardFarmer.Value,happiness=(int)a.happiness.Value,produce,tool=data?.HarvestTool});
            }
        }
        Scan(farm,PlaceName(farm.Name));
        foreach(var b in farm.buildings)Scan(b.GetIndoors(),BuildingLabel(b));
        foreach(var loc in Game1.locations)
            if((loc.IsGreenhouse&&farm.greenhouseUnlocked.Value)||loc.Name=="FarmHouse"||
                (loc.Name is "IslandWest" or "IslandFarmHouse" && AvailableLocation(loc.Name))||
                (loc.Name=="Cellar"&&Game1.player.HouseUpgradeLevel>=3))Scan(loc,PlaceName(loc.Name));
        var bin=farm.getShippingBin(Game1.player).OfType<SObject>().Where(o=>o.canBeShipped())
            .Select(o=>new{name=o.DisplayName,qty=o.Stack,value=(long)o.Stack*o.sellToStorePrice(Game1.player.UniqueMultiplayerID)})
            .ToArray();
        return new{animals,rooms,trough,hay=farm.piecesOfHay.Value,capacity=farm.GetHayCapacity(),machines,accounts,bin};
    }
    static string BuildingLabel(StardewValley.Buildings.Building b)
    {
        string label=b.GetData()?.Name;
        return (string.IsNullOrEmpty(label)?b.buildingType.Value:TokenParser.ParseText(label))+
            $" ({b.tileX.Value}, {b.tileY.Value})";
    }
}

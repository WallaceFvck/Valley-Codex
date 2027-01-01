using System;
using System.Collections.Generic;
using System.Linq;
using StardewValley;
using StardewValley.Locations;
using StardewValley.Objects;
using StardewValley.TerrainFeatures;
using StardewValley.TokenizableStrings;
using SObject=StardewValley.Object;

internal sealed partial class Diary
{
    static bool Joja => Game1.MasterPlayer.mailReceived.Contains("JojaMember") || Utility.hasFinishedJojaRoute();
    static string ObjectId(string key) => ItemRegistry.ManuallyQualifyItemId(key,"(O)");
    static int BundleSlot(string key)
    {
        string[] fields=key.Split('/');
        if(fields.Length!=3 || !int.TryParse(fields[0],out int number) || !int.TryParse(fields[1],out int index)
          || !int.TryParse(fields[2],out int need) || !Game1.netWorldState.Value.Bundles.TryGetValue(number,out var slots)
          || index<0 || index>=slots.Length)return -1;
        return slots[index] || slots.Count(x=>x)>=need ? 1 : 0;
    }

    static object FarmTerrain(){
        var farm=Game1.getFarm();
        var layer=farm.Map.Layers[0];
        int width=layer.LayerWidth,height=layer.LayerHeight;
        if(width<=0||height<=0||(long)width*height>100000)return null;
        var cells=new char[width*height];
        var walls=farm.Map.GetLayer("Buildings");
        for(int y=0;y<height;y++)for(int x=0;x<width;x++){
            cells[x+y*width]=farm.isWaterTile(x,y)?'w':layer.Tiles[x,y]==null?'v':
                walls!=null&&x<walls.LayerWidth&&y<walls.LayerHeight&&walls.Tiles[x,y]!=null?'b':'g';
        }
        foreach(var pair in farm.terrainFeatures.Pairs){
            int x=(int)pair.Key.X,y=(int)pair.Key.Y;
            if(x<0||x>=width||y<0||y>=height)continue;
            cells[x+width*y]=pair.Value switch {
                Tree or FruitTree=>'t',HoeDirt=>'d',Flooring=>'p',Grass=>'a',_=>cells[x+width*y]
            };
        }
        return new{width,height,cells=new string(cells),buildings=farm.buildings.Select(b=>new{
            x=b.tileX.Value,y=b.tileY.Value,w=b.tilesWide.Value,h=b.tilesHigh.Value}).ToArray()};
    }

    object FarmGoals()
    {
        var farm=Game1.getFarm();
        var stock=new Dictionary<string,List<int[]>>();
        var crops=new Dictionary<string,int>();
        var plots=new List<Plot>();
        var visited=new HashSet<Chest>();
        var atlas=new List<object>();
        var issues=new HashSet<string>();
        var catalog=new Dictionary<string,object>();
        var social=new Dictionary<string,object>();
        var food=new HashSet<string>();
        var samples=new Dictionary<string,Item>();
        var priced=new Dictionary<(string,int),SObject>();
        var mixed=new HashSet<(string,int)>();
        void Store(Item item,int source){
            if(item==null || !item.QualifiedItemId.StartsWith("(O)"))return;
            samples.TryAdd(item.QualifiedItemId,item);
            if(item is SObject meal&&meal.Edibility>0)food.Add(item.QualifiedItemId);
            if(item is SObject o&&o.canBeShipped()){
                var variant=(o.QualifiedItemId,o.Quality);
                if(!priced.TryAdd(variant,o)&&priced[variant].Price!=o.Price)mixed.Add(variant);
            }
            if(!stock.TryGetValue(item.QualifiedItemId,out var stacks))stock[item.QualifiedItemId]=stacks=new();
            stacks.Add(new[]{item.Stack,item.Quality,source});
        }
        foreach(var item in Game1.player.Items)Store(item,0);
        var sources=new Dictionary<int,string>();
        var inspected=new HashSet<GameLocation>();
        void Inspect(GameLocation loc,bool field=false){
            if(loc==null || !inspected.Add(loc)||loc.IsGreenhouse&&!farm.greenhouseUnlocked.Value||
                loc.Name=="Cellar"&&Game1.player.HouseUpgradeLevel<3||!AvailableLocation(loc.Name))return;
            var region=loc.NameOrUniqueName;
            void Mark(string layer,int x,int y,string name,string key="",int radius=0)=>atlas.Add(new{region,layer,x,y,name,key,radius});
            void ScanChest(Chest chest,string label){
                if(chest==null || !visited.Add(chest))return;
                int source=sources.Count+2;
                sources[source]=region+" • "+label;
                Mark("stock",(int)chest.TileLocation.X,(int)chest.TileLocation.Y,label,source.ToString());
                foreach(var item in chest.GetItemsForPlayer(Game1.player.UniqueMultiplayerID))Store(item,source);
            }
            if(loc is FarmHouse or IslandFarmHouse)ScanChest(loc.GetFridge(false),LocalizedContentManager.CurrentLanguageCode==LocalizedContentManager.LanguageCode.pt?"Geladeira":"Fridge");
            foreach(var obj in loc.Objects.Values){
                if(obj is Chest chest && chest.playerChest.Value)
                    ScanChest(chest,$"{chest.DisplayName} ({chest.TileLocation.X}, {chest.TileLocation.Y})");
            }
            try{
                if(loc==farm)foreach(var b in farm.buildings)Mark("build",b.tileX.Value,b.tileY.Value,BuildingLabel(b),b.buildingType.Value);
                foreach(var o in loc.Objects.Values){
                    int x=(int)o.TileLocation.X,y=(int)o.TileLocation.Y;
                    if(o is IndoorPot pot)Mark("pot",x,y,pot.hoeDirt.Value?.crop is Crop crop?ItemRegistry.GetData(ObjectId(crop.indexOfHarvest.Value))?.DisplayName??o.DisplayName:o.DisplayName);
                    if(o.IsScarecrow())Mark("guard",x,y,o.DisplayName,"",o.GetRadiusForScarecrow());
                    if(o.IsSprinkler())foreach(var v in o.GetSprinklerTiles())Mark("water",(int)v.X,(int)v.Y,o.DisplayName);
                }
                foreach(var pair in loc.terrainFeatures.Pairs){
                    int x=(int)pair.Key.X,y=(int)pair.Key.Y;
                    if(pair.Value is FruitTree tree)Mark("tree",x,y,Pt?"Árvore frutífera":"Fruit tree","",tree.fruit.Count);
                    if(pair.Value is HoeDirt soil&&soil.crop!=null&&!soil.crop.dead.Value){
                        string id=ObjectId(soil.crop.indexOfHarvest.Value);
                        Mark(soil.readyForHarvest()?"ripe":soil.state.Value==0&&soil.needsWatering()?"dry":"crop",x,y,ItemRegistry.GetData(id)?.DisplayName??id,id);
                    }
                }
            }catch(Exception ex){issues.Add(region+" • "+ex.GetType().Name);}
            bool island=loc.Name=="IslandWest";
            if(!field && !loc.IsGreenhouse && !island)return;
            foreach(var tile in loc.terrainFeatures.Values){
                if(tile is not HoeDirt soil || soil.crop==null || soil.crop.dead.Value)continue;
                if(soil.crop.forageCrop.Value)continue;
                var key=ObjectId(soil.crop.indexOfHarvest.Value);
                var plot=ReadPlot(loc,soil,key);
                if(plot!=null)plots.Add(plot);
                crops[key]=crops.GetValueOrDefault(key)+1;
            }
        }
        Inspect(farm,true);
        foreach(var b in farm.buildings)Inspect(b.GetIndoors(),true);
        foreach(var location in Game1.locations)Inspect(location);
        var f=Game1.player;
        var recipes=new Dictionary<string,object>();
        foreach(bool cooking in new[]{true,false}){
            var data=cooking?CraftingRecipe.cookingRecipes:CraftingRecipe.craftingRecipes;
            foreach(string key in data.Keys){
                try{
                bool known=cooking?f.cookingRecipes.ContainsKey(key):f.craftingRecipes.ContainsKey(key);
                var recipe=new CraftingRecipe(key,cooking);
                var rid=(cooking?"cook|":"craft|")+key;
                var output=recipe.GetItemData(true);
                var buffs=cooking&&output?.RawData is StardewValley.GameData.Objects.ObjectData raw?
                    raw.Buffs?.Select(b=>new{b.BuffId,b.Duration,stats=b.CustomAttributes==null?null:new{
                        b.CustomAttributes.FarmingLevel,b.CustomAttributes.MiningLevel,b.CustomAttributes.FishingLevel,
                        b.CustomAttributes.ForagingLevel,b.CustomAttributes.LuckLevel,b.CustomAttributes.Speed,
                        b.CustomAttributes.Defense,b.CustomAttributes.Attack}}).ToArray():null;
                catalog[rid]=new{known,name=recipe.DisplayName,key=output?.QualifiedItemId,qty=recipe.numberProducedPerCraft,buffs};
                if(!known)continue;
                recipes[rid]=recipe.recipeList.Select(pair=>new{
                    key=pair.Key.StartsWith("-")?null:ObjectId(pair.Key),
                    count=pair.Value,name=recipe.getNameFromIndex(pair.Key),
                    items=samples.Where(p=>CraftingRecipe.ItemMatchesForCrafting(p.Value,pair.Key)).Select(p=>p.Key).ToArray()
                }).ToArray();
                }catch(Exception ex){issues.Add(key+" • "+ex.GetType().Name);}
            }
        }
        foreach(var p in Game1.characterData){
            try{
                var npc=Game1.getCharacterFromName(p.Key);
                if(npc==null||!npc.CanSocialize)continue;
                var tastes=new Dictionary<string,int>();
                var revealed=new List<string>();
                foreach(var pair in samples){
                    if(!pair.Value.canBeGivenAsGift())continue;
                    int taste=npc.getGiftTasteForThisItem(pair.Value);
                    if(taste==8)continue;
                    tastes[pair.Key]=taste;
                    if(f.hasGiftTasteBeenRevealed(npc,pair.Value.ItemId)||f.hasGiftTasteBeenRevealed(npc,pair.Key))revealed.Add(pair.Key);
                }
                social[p.Key]=new{season=npc.Birthday_Season,day=npc.Birthday_Day,region=npc.currentLocation?.NameOrUniqueName,
                    x=npc.TilePoint.X,y=npc.TilePoint.Y,tastes,revealed};
            }catch(Exception ex){issues.Add(p.Key+" • "+ex.GetType().Name);}
        }
        object terrain=null;
        try{terrain=FarmTerrain();}catch(Exception ex){issues.Add("Farm • "+ex.GetType().Name);}
        var contacts=new Dictionary<string,object>();
        foreach(var pair in f.friendshipData.Pairs){
            var npc=Game1.getCharacterFromName(pair.Key);
            if(npc==null || !npc.CanSocialize)continue;
            var rel=pair.Value;
            contacts[pair.Key]=new{talked=rel.TalkedToToday,gifts=rel.GiftsThisWeek,points=rel.Points};
        }
        var planning=new{recipes,contacts,kitchen=f.HouseUpgradeLevel>0,
            island=AvailableLocation("IslandSouth"),cavern=f.hasSkullKey,skills=new[]{f.farmingLevel.Value,f.fishingLevel.Value,f.foragingLevel.Value,f.miningLevel.Value,f.combatLevel.Value}};
        var planting=Game1.cropData.Where(p=>!string.IsNullOrEmpty(p.Value.HarvestItemId) && p.Value.Seasons?.Count>0)
            .Select(p=>new{key=ObjectId(p.Value.HarvestItemId),seed=ObjectId(p.Key),
                sale=(ItemRegistry.Create(ObjectId(p.Value.HarvestItemId),allowNull:true) as SObject)?.sellToStorePrice(f.UniqueMultiplayerID),
                name=ItemRegistry.GetData(ObjectId(p.Value.HarvestItemId))?.DisplayName??p.Value.HarvestItemId,
                seedName=ItemRegistry.GetData(ObjectId(p.Key))?.DisplayName??p.Key,
                phases=p.Value.DaysInPhase,regrow=p.Value.RegrowDays,paddy=p.Value.IsPaddyCrop,
                days=p.Value.DaysInPhase.Sum(),seasons=p.Value.Seasons.Select(x=>(int)x)});
        var forage=new List<object>();
        foreach(var location in Game1.locationData){
            if(location.Value.Forage==null || location.Key=="Default" || !AvailableLocation(location.Key))continue;
            foreach(var row in location.Value.Forage){
                if(string.IsNullOrEmpty(row.ItemId) || !row.Season.HasValue)continue;
                forage.Add(new{key=ObjectId(row.ItemId),season=(int)row.Season.Value,place=PlaceName(location.Key)});
            }
        }
        return new{
            terrain,atlas,issues,catalog,social,food,
            tools=new{pick=f.Items.Any(i=>i is StardewValley.Tools.Pickaxe),weapon=f.Items.Any(i=>i is StardewValley.Tools.MeleeWeapon),
                slots=f.MaxItems-f.Items.Count(i=>i!=null),house=f.HouseUpgradeLevel},
            prices=Prices(priced.Where(p=>!mixed.Contains(p.Key)).Select(p=>p.Value)),
            cropPrices=plots.Select(p=>p.key).Distinct().Select(k=>ItemRegistry.Create(k,allowNull:true) as SObject)
                .Where(o=>o!=null&&o.canBeShipped()).DistinctBy(o=>o.QualifiedItemId)
                .ToDictionary(o=>o.QualifiedItemId,o=>o.sellToStorePrice(f.UniqueMultiplayerID)),
            blueprints=Game1.buildingData.Where(p=>!string.IsNullOrWhiteSpace(p.Value.Builder)&&p.Value.Builder!="None"&&p.Value.BuildCost>=0)
                .Select(p=>new {
                    key=p.Key,name=TokenParser.ParseText(p.Value.Name),builder=p.Value.Builder,
                    cost=p.Value.BuildCost,days=p.Value.BuildDays,baseKey=p.Value.BuildingToUpgrade,
                    conditional=!string.IsNullOrWhiteSpace(p.Value.BuildCondition),
                    built=farm.buildings.Count(b=>b.buildingType.Value==p.Key&&!b.isUnderConstruction()),
                    started=farm.buildings.Count(b=>b.isUnderConstruction()&&(b.upgradeName.Value==p.Key||
                        (b.buildingType.Value==p.Key&&b.daysOfConstructionLeft.Value>0))),
                    materials=p.Value.BuildMaterials?.Select(m=>new{key=ObjectId(m.ItemId),qty=m.Amount})
                }),
            noShipping=samples.Where(p=>p.Value is StardewValley.Object item&&!item.canBeShipped()).Select(p=>p.Key),
            stockNames=samples.ToDictionary(p=>p.Key,p=>p.Value.DisplayName),
            plots=plots.GroupBy(p=>p).Select(g=>new{plot=g.Key,count=g.Count()}),
            agriculturist=f.professions.Contains(Farmer.agriculturist),
            planning,stock,sources,crops,planting,forage,year=Game1.year,greenhouse=farm.greenhouseUnlocked.Value,
            structures=farm.buildings.Where(b=>!b.isUnderConstruction()).Select(b=>b.buildingType.Value).Distinct(),
            desert=Game1.MasterPlayer.mailReceived.Contains("ccVault"),
            joja=Joja,centerDone=Game1.MasterPlayer.hasCompletedCommunityCenter(),
            canRead=Game1.player.hasOrWillReceiveMail("canReadJunimoText"),
            wizard=Game1.player.hasOrWillReceiveMail("wizardJunimoNote"),
            completed=Game1.netWorldState.Value.Bundles.Pairs.Count(b=>b.Value.All(slot=>slot) &&
                Game1.netWorldState.Value.BundleData.Keys.Any(k=>k.EndsWith("/"+b.Key) && !k.StartsWith("Abandoned Joja Mart/"))),
            museum=MuseumData()
        };
    }

    static bool AvailableLocation(string key)
    {
        if(key is "Temp" or "fishingGame" || key.StartsWith("Farm_"))return false;
        if(key.StartsWith("Island") || key=="Caldera")return Game1.MasterPlayer.hasOrWillReceiveMail("willyBoatFixed");
        if(key=="WitchSwamp" || key=="WitchHut")return Game1.player.hasOrWillReceiveMail("henchmanGone");
        if(key=="Railroad")return Today>=30;
        if(key=="Desert")return Game1.MasterPlayer.hasOrWillReceiveMail("ccVault");
        if(key=="UndergroundMine")return Today>=4 || Game1.player.deepestMineLevel>0;
        if(key is "BeachNightMarket" or "Submarine")return Game1.currentSeason=="winter" && Game1.dayOfMonth is >=15 and <=17;
        if(key is "Sewer" or "BugLand")return Game1.player.hasRustyKey;
        return true;
    }

    static string PlaceName(string key)
    {
        if(key=="Mine")return LocalizedContentManager.CurrentLanguageCode==LocalizedContentManager.LanguageCode.pt?"Entrada das Minas":"Mine entrance";
        string label=Game1.getLocationFromName(key)?.DisplayName;
        if(!string.IsNullOrWhiteSpace(label) && label!=key)return label;
        bool pt=StardewValley.LocalizedContentManager.CurrentLanguageCode==StardewValley.LocalizedContentManager.LanguageCode.pt;
        if(key.StartsWith("Island"))return pt?"Ilha Gengibre":"Ginger Island";
        return key switch {
            "Caldera"=>pt?"Caldeira do Vulcão":"Volcano Caldera",
            "Submarine"=>pt?"Submarino":"Submarine",
            "BeachNightMarket"=>pt?"Mercado Noturno":"Night Market",
            "UndergroundMine"=>pt?"Minas":"Mines",
            "WitchSwamp"=>pt?"Pântano da Bruxa":"Witch’s Swamp",
            "BugLand"=>pt?"Covil dos Insetos Mutantes":"Mutant Bug Lair",
            _=>key
        };
    }

    static object MuseumData()
    {
        var sources=new Dictionary<string,List<string>>();
        foreach(var pair in Game1.objectData){
            if(pair.Value.GeodeDrops==null)continue;
            foreach(var drop in pair.Value.GeodeDrops){
                void Add(string item){
                    if(string.IsNullOrEmpty(item) || item.Contains(' '))return;
                    var key=ObjectId(item);
                    if(!sources.TryGetValue(key,out var list))sources[key]=list=new();
                    string geode=ObjectId(pair.Key);
                    if(!list.Contains(geode))list.Add(geode);
                }
                Add(drop.ItemId);
                if(drop.RandomItemId!=null)foreach(var id in drop.RandomItemId)Add(id);
            }
        }
        var missing=new List<object>();
        int total=0;
        foreach(var pair in Game1.objectData){
            string key=ObjectId(pair.Key);
            if(!LibraryMuseum.IsItemSuitableForDonation(key,false))continue;
            total++;
            if(LibraryMuseum.HasDonatedArtifact(key))continue;
            var places=pair.Value.ArtifactSpotChances?.Where(x=>x.Value>0).OrderByDescending(x=>x.Value)
                .Take(4).Select(x=>PlaceName(x.Key)).ToArray();
            missing.Add(new{key,name=ItemRegistry.GetData(key)?.DisplayName??pair.Value.Name,
                artifact=pair.Value.Type=="Arch",places,geodes=sources.GetValueOrDefault(key)});
        }
        return new{total,missing};
    }
}

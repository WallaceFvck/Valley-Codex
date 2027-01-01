using System;
using System.Linq;
using Microsoft.Xna.Framework;
using StardewModdingAPI;
using StardewValley;
using StardewValley.Menus;
using StardewValley.TerrainFeatures;
using StardewValley.Characters;
using StardewValley.Monsters;
using StardewValley.TokenizableStrings;
using System.Reflection;

sealed record Lookup(string Name, string Question,string ItemKey=null);

static class TargetResolver
{
    const BindingFlags Fields=BindingFlags.Instance|BindingFlags.Public|BindingFlags.NonPublic;
    static (string Id,string Name)[] mods=Array.Empty<(string,string)>();
    public static void IndexMods(IModRegistry registry)
    {
        mods=registry.GetAll().Select(mod=>(Id:mod.Manifest.UniqueID,Name:mod.Manifest.Name))
            .OrderByDescending(m=>m.Id.Length).ToArray();
    }
    static Lookup ResolveItem(ISalable entry,string category="item")
    {
        if(entry is not Item item)return Describe(entry?.DisplayName,category);
        string mod=null;
        if(item is Tool && (item.ItemId.StartsWith("PeacefulEnd.AlternativeTextures_",StringComparison.OrdinalIgnoreCase)
            || item.modData.ContainsKey("AlternativeTextures.PaintBucketFlag")
            || item.modData.ContainsKey("AlternativeTexturesPaintBucketFlag")
            || item.modData.ContainsKey("AlternativeTextures.PaintBrushFlag")
            || item.modData.ContainsKey("AlternativeTextures.SprayCanFlag")
            || item.modData.ContainsKey("AlternativeTextures.ScissorsFlag")))
            mod="Alternative Textures";
        else if(item.ItemId.Length>3){
            foreach(var m in mods)
                if(item.ItemId.Length>m.Id.Length && item.ItemId[m.Id.Length] is '_' or '.' or '/' &&
                    item.ItemId.StartsWith(m.Id,StringComparison.OrdinalIgnoreCase)){
                    mod=m.Name;
                    break;
                }
        }
        string display=Language.Code=="en" && mod==null && !string.IsNullOrWhiteSpace(item.Name)
            && Language.IsFallback ? item.Name : item.DisplayName;
        if(item is Tool)category="tool";
        var result=Describe(display,mod!=null?category+" from mod "+mod:category);
        return result!=null && item.QualifiedItemId.StartsWith("(O)") ? result with { ItemKey=item.QualifiedItemId } : result;
    }
    static Lookup Describe(string name, string kind="item")
    {
        if (string.IsNullOrWhiteSpace(name)) return null;
        name = new string(name.Where(c=>!char.IsControl(c)).Take(90).ToArray());
        {
            var context=kind.Split(" from mod ",2);
            string detail=context.Length>1 ? $"Mod: {context[1]}. How do I obtain and use this?" : kind switch {
                "villager" => "Where can I find them, when is their birthday and what gifts do they love?",
                "monster" => "Where does it spawn, how do I defeat it and what does it drop?",
                "fishing" => "Which fish are available here by season, time and weather?",
                "crop" => "When should I plant it and how long does it take to grow?",
                "recipe" => "How do I unlock it and which ingredients do I need?",
                "obstacle" => "How do I remove it and what does it drop?",
                "building" => "What does it cost and how do I build and use it?",
                "terrain" or "family" or "pet" or "mount" or "farm animal" => "How does it work? Give practical tips.",
                _ => "How do I obtain and use it? Is it worth keeping?"
            };
            return new(name,$"Stardew Valley 1.6 — {name} ({kind}). {detail} Answer in {Language.Google}.");
        }

    }
    static Lookup CharacterTarget(NPC n)
    {
        if(n is Child) return Describe(Language.Target(0),"family");
        if(n is Pet) return Describe(Language.Target(1),"pet");
        if(n is Horse) return Describe(Language.Target(2),"mount");
        if(n is Monster) return Describe(n.displayName,"monster");
        return Describe(n.displayName,"villager");
    }
    static Lookup Menu(IClickableMenu menu,int x,int y)
    {
        if(menu==null)return null;
        if(menu.GetChildMenu() is IClickableMenu child) return Menu(child,x,y);
        if(menu is GameMenu tabs) return Menu(tabs.GetCurrentPage(),x,y);
        if(menu is SocialPage social){
            for(int i=0;i<Math.Min(social.characterSlots.Count,social.SocialEntries.Count);i++)
                if(social.characterSlots[i].bounds.Contains(x,y) && social.SocialEntries[i].Character is NPC n) return CharacterTarget(n);
            return null;
        }
        string recipe=(menu as CraftingPage)?.hoverRecipe?.DisplayName;
        if(menu.GetType().FullName=="Leclair.Stardew.BetterCrafting.Menus.BetterCraftingPage"){
            var value=menu.GetType().GetField("hoverRecipe",Fields)?.GetValue(menu);
            var contract=value?.GetType().GetInterface("Leclair.Stardew.Common.Crafting.IRecipe");
            recipe=contract?.GetProperty("DisplayName")?.GetValue(value) as string;
        }
        if(!string.IsNullOrWhiteSpace(recipe))
            return Describe(recipe,"recipe");
        ISalable item = menu switch {
            InventoryPage inv => inv.inventory.getItemAt(x,y) ?? inv.hoveredItem,
            InventoryMenu slots => slots.getItemAt(x,y),
            ShopMenu shop => shop.hoveredItem ?? shop.inventory?.getItemAt(x,y),
            ItemGrabMenu chest => chest.ItemsToGrabMenu?.getItemAt(x,y) ?? chest.inventory?.getItemAt(x,y) ?? chest.hoveredItem,
            MenuWithInventory bag => bag.inventory?.getItemAt(x,y) ?? bag.hoveredItem,
            CraftingPage page => page.hoverItem,
            _ => null
        };
        if(item==null){
            foreach(var name in new[]{"hoverItem","hoveredItem","_hoveredItem"})
                if(menu.GetType().GetField(name,Fields)?.GetValue(menu) is ISalable found){item=found;break;}
        }
        return ResolveItem(item);
    }
    static string Product(string id) => string.IsNullOrWhiteSpace(id) ? null :
        ItemRegistry.GetData(id.StartsWith("(") ? id : "(O)"+id)?.DisplayName;

    public static Lookup Resolve(ICursorPosition cursor)
    {
        int x=Game1.getMouseX(true), y=Game1.getMouseY(true);
        if(Game1.activeClickableMenu is IClickableMenu menu) return Menu(menu,x,y);
        foreach(var bar in Game1.onScreenMenus.OfType<Toolbar>()){
            var slot=bar.buttons.Find(b=>b.bounds.Contains(x,y));
            if(slot!=null && int.TryParse(slot.name,out int i) && i>=0 && i<Game1.player.Items.Count)
                return ResolveItem(Game1.player.Items[i]);
        }
        var loc=Game1.currentLocation;
        var tile=cursor.Tile;
        if(!loc.isTileOnMap(tile))return null;
        var pixel=cursor.AbsolutePixels.ToPoint();
        foreach(var n in loc.characters){
            var box=n.GetBoundingBox();
            int extra=Math.Max(0,(n.Sprite?.SpriteHeight??16)*4-box.Height);
            box.Y-=extra;box.Height+=extra;
            if(box.Contains(pixel)) return CharacterTarget(n);
        }
        foreach(var animal in loc.Animals.Values)
            if(animal.GetCursorPetBoundingBox().Contains(pixel)) return Describe(FarmAnimal.GetDisplayName(animal.type.Value,false)??animal.type.Value,"farm animal");
        if(loc.objects.TryGetValue(tile,out var obj)) return ResolveItem(obj);
        if(loc.GetFurnitureAt(tile) is Item furniture) return ResolveItem(furniture,"furniture");
        if(loc.terrainFeatures.TryGetValue(tile,out var terrain)){
            if(terrain is HoeDirt dirt && dirt.crop is Crop crop && !string.IsNullOrEmpty(crop.indexOfHarvest.Value))
                return Describe(Product(crop.indexOfHarvest.Value),"crop");
            var name=terrain switch {
                FruitTree fruit=>fruit.GetDisplayName(),
                Tree tree=>tree.treeType.Value switch {"1"=>Language.Target(3),"2"=>Language.Target(4),"3"=>Language.Target(5),"6" or "9"=>Language.Target(6),"7"=>Language.Target(7),"8"=>Language.Target(8),"10" or "11" or "12"=>Language.Target(9),"13"=>Language.Target(10),_=>Language.Target(11)},
                Grass=>Language.Target(12), Bush=>Language.Target(13), HoeDirt=>Language.Target(14), Flooring=>Language.Target(15),_=>null
            };
            if(name!=null)return Describe(name,"terrain");
        }
        foreach(var clump in loc.resourceClumps){
            if(!clump.getBoundingBox().Contains(pixel))continue;
            if(clump is GiantCrop giant)
                return Describe(Product(giant.GetData()?.FromItemId)??Language.Target(16),"giant crop");
            return Describe(clump.parentSheetIndex.Value switch {600=>Language.Target(17),602=>Language.Target(18),622=>Language.Target(19),44 or 46=>Language.Target(20),_=>Language.Target(21)},"obstacle");
        }
        if(loc.getBuildingAt(tile) is {} building){
            var name=building.GetData()?.Name;
            return Describe(name==null?building.buildingType.Value:TokenParser.ParseText(name),"building");
        }
        if(loc.isWaterTile((int)tile.X,(int)tile.Y))
            return Describe(loc.DisplayName,"fishing");
        return null;
    }
}

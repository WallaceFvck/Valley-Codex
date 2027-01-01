using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using StardewValley;
using StardewValley.Extensions;
using StardewValley.ItemTypeDefinitions;
using StardewValley.GameData.Objects;
using StardewValley.TokenizableStrings;

internal static class Perfection
{
    internal record Entry(string name, int current, int total = 1, string key = null);
    internal record Goal(string id, int weight, int current, int total, List<Entry> entries, string farmer);

    public static List<Goal> Read()
    {
        var world = Game1.netWorldState.Value;
        var goals = new List<Goal>();
        string Other(Farmer f) => f == null || f == Game1.player ? null : f.Name;
        void Add(string id, int weight, IEnumerable<Entry> items, Farmer f = null)
        {
            var rows = items.ToList();
            goals.Add(new(id, weight, rows.Count(x => x.current >= x.total), rows.Count, rows, Other(f)));
        }

        var ship = Utility.GetFarmCompletion(Utility.getFarmerItemsShippedPercent).Key;
        var fish = Utility.GetFarmCompletion(Utility.getFishCaughtPercent).Key;
        var shipped = new List<Entry>();
        var caught = new List<Entry>();
        foreach (var item in ItemRegistry.GetObjectTypeDefinition().GetAllData())
        {
            if (item.Category != -7 && item.Category != -2 && StardewValley.Object.isPotentialBasicShipped(item.ItemId, item.Category, item.ObjectType))
                shipped.Add(new(item.DisplayName, ship.basicShipped.ContainsKey(item.ItemId) ? 1 : 0, 1, item.ItemId));
            if (item.ObjectType == "Fish" && item.RawData is not ObjectData { ExcludeFromFishingCollection: true })
                caught.Add(new(item.DisplayName, fish.fishCaught.ContainsKey(item.QualifiedItemId) ? 1 : 0, 1, item.QualifiedItemId));
        }
        Add("ship", 15, shipped, ship);
        Entry Building(string key) => new(key, Game1.IsBuildingConstructed(key) ? 1 : 0);
        Add("obelisk", 4, new[]{"Water","Earth","Desert","Island"}.Select(x => Building(x+" Obelisk")));
        Add("clock", 10, new[]{Building("Gold Clock")});

        var quests = DataLoader.MonsterSlayerQuests(Game1.content).Where(q => q.Value.Targets != null && q.Value.Count > 0).ToList();
        List<Entry> Kills(Farmer f) => quests.Select(q => new Entry(TokenParser.ParseText(q.Value.DisplayName),
            q.Value.Targets.Sum(t => f.stats.getMonstersKilled(t)), q.Value.Count,q.Key)).ToList();
        var hero = Utility.GetFarmCompletion(f => f.hasCompletedAllMonsterSlayerQuests.Value ? float.MaxValue :
            Kills(f).Count(x => x.current >= x.total)).Key;
        Add("guild", 10, Kills(hero), hero);

        var friend = Utility.GetFarmCompletion(Utility.getMaxedFriendshipPercent).Key;
        Add("friends", 11, Game1.characterData.Where(c => c.Value.PerfectionScore && !GameStateQuery.IsImmutablyFalse(c.Value.CanSocialize))
            .Select(c => new Entry(string.IsNullOrEmpty(c.Value.DisplayName) ? c.Key : TokenParser.ParseText(c.Value.DisplayName),
                friend.getFriendshipHeartLevelForNPC(c.Key), c.Value.CanBeRomanced ? 8 : 10,c.Key)), friend);
        var farmer = Utility.GetFarmCompletion(f => (float)Math.Min(f.Level,25)).Key;
        goals.Add(new("level", 5, Math.Min(farmer.Level,25), 25, new(), Other(farmer)));
        var star = Utility.GetFarmCompletion(f => Utility.foundAllStardrops(f) ? 7f : Utility.numStardropsFound(f)).Key;
        Add("stars", 10, new[]{"CF_Fair","CF_Fish","CF_Mines","CF_Sewer","museumComplete","CF_Spouse","CF_Statue"}
            .Select(k => new Entry(k, star.hasOrWillReceiveMail(k) || (k == "CF_Mines" && star.chestConsumedMineLevels.TryGetValue(100,out var used) && used) ? 1 : 0)), star);

        var cook = Utility.GetFarmCompletion(Utility.getCookedRecipesPercent).Key;
        var craft = Utility.GetFarmCompletion(Utility.getCraftedRecipesPercent).Key;
        Add("cook", 10, CraftingRecipe.cookingRecipes.Select(r => {
            var id = ArgUtility.SplitBySpaceAndGet(ArgUtility.Get(r.Value.Split('/'),2),0);
            return new Entry(ItemRegistry.GetData(id)?.DisplayName ?? r.Key, cook.cookingRecipes.ContainsKey(r.Key) && cook.recipesCooked.ContainsKey(id) ? 1 : 0,1,r.Key);
        }), cook);
        Add("craft", 10, CraftingRecipe.craftingRecipes.Keys.Where(k => k != "Wedding Ring")
            .Select(k => new Entry(new CraftingRecipe(k,false).DisplayName, craft.craftingRecipes.TryGetValue(k,out int n) && n > 0 ? 1 : 0,1,k)), craft);
        Add("fish", 10, caught, fish);
        goals.Add(new("nuts", 5, Math.Min(world.GoldenWalnutsFound,130), 130, new(), null));
        return goals;
    }

    public static string Snapshot(List<Goal> goals)
    {
        var world = Game1.netWorldState.Value;
        float score = Utility.percentGameComplete() + world.PerfectionWaivers * .01f;
        return JsonSerializer.Serialize(new { score = Math.Clamp(score,0,1), waivers = world.PerfectionWaivers, goals });
    }
}

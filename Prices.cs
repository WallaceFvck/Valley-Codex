using System.Collections.Generic;
using System.Linq;
using StardewValley;
using SObject=StardewValley.Object;

internal sealed partial class Diary
{
    // Price a single unit. Only use deterministic conversions with a known game rule.
    static List<object> Prices(IEnumerable<SObject> items)
    {
        var data=DataLoader.Machines(Game1.content);
        var types=ItemRegistry.GetObjectTypeDefinition();
        long farmer=Game1.player.UniqueMultiplayerID;
        var prices=new List<object>();
        foreach(var item in items){
            var options=new List<object>();
            void Add(string id,string rule,SObject output){
                if(output==null||!data.TryGetValue(id,out var machine))return;
                var recipe=machine.OutputRules?.FirstOrDefault(r=>r.Id=="Default_"+rule);
                if(recipe==null||recipe.MinutesUntilReady<=0)return;
                options.Add(new{machine=ItemRegistry.GetData(id)?.DisplayName??id,product=output.DisplayName,
                    minutes=recipe.MinutesUntilReady,price=output.sellToStorePrice(farmer)});
            }
            if(item.Category==SObject.FruitsCategory){
                Add("(BC)12","Wine",types.CreateFlavoredWine(item));
                Add("(BC)15","Jelly",types.CreateFlavoredJelly(item));
            }else if(item.Category==SObject.VegetableCategory){
                if(item.ItemId is not ("262" or "304" or "815" or "423" or "271"))
                    Add("(BC)12","Juice",types.CreateFlavoredJuice(item));
                Add("(BC)15","Pickled",types.CreateFlavoredPickle(item));
            }else if(item.ItemId is "184" or "186" or "436" or "438"){
                bool goat=item.ItemId is "436" or "438",large=item.ItemId is "186" or "438";
                Add("(BC)16",(large?"Large":"")+(goat?"GoatMilk":"Milk"),
                    (SObject)ItemRegistry.Create(goat?"(O)426":"(O)424",1,large?2:0));
            }else if(item.ItemId is "176" or "180" or "174" or "182"){
                bool large=item.ItemId is "174" or "182";
                Add("(BC)24",large?"LargeEgg":"Egg",(SObject)ItemRegistry.Create("(O)306",1,large?2:0));
            }
            prices.Add(new{key=item.QualifiedItemId,quality=item.Quality,name=item.DisplayName,
                price=item.sellToStorePrice(farmer),options});
        }
        return prices;
    }
}

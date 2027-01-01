using System;
using System.Linq;
using StardewValley;
using StardewValley.TerrainFeatures;

internal sealed partial class Diary
{
    // Equal plant states share one row in the snapshot, independent of plot size.
    internal sealed record Plot(string seed,string key,string name,string place,bool sheltered,
        int left,int regrow,bool dry,bool accelerated,int seasons);

    internal static Plot ReadPlot(GameLocation location,HoeDirt soil,string key)
    {
        var crop=soil.crop;
        var data=crop.GetData();
        if(data==null || data.Seasons==null || crop.phaseDays.Count<2)return null;
        int phase=crop.currentPhase.Value;
        if(phase<0 || phase>=crop.phaseDays.Count)return null;
        int elapsed=crop.dayOfCurrentPhase.Value;
        int remaining=0,total=0;
        // The final phase is a sentinel. After picking, the counter runs backwards.
        for(int i=0;i<crop.phaseDays.Count-1;i++){
            int length=crop.phaseDays[i];
            total+=length;
            if(i>=phase)remaining+=length;
        }
        bool ready=soil.readyForHarvest();
        int left=ready?0:Math.Max(1,crop.fullyGrown.Value?elapsed:remaining-elapsed);
        int seasons=0;
        foreach(var season in data.Seasons)seasons|=1<<(int)season;
        string seed=ObjectId(crop.netSeedIndex.Value);
        string name=ItemRegistry.GetData(key)?.DisplayName??ItemRegistry.GetData(seed)?.DisplayName??key;
        return new Plot(seed,key,name,PlaceName(location.Name),location.SeedsIgnoreSeasonsHere(),
            left,data.RegrowDays,!ready&&soil.needsWatering()&&!soil.isWatered(),
            total<data.DaysInPhase.Sum(),seasons);
    }
}

using System;
using static Language;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;

sealed class Guide
{
    readonly string file;
    readonly List<string> stars = new List<string>();
    readonly List<string> recent = new List<string>();
    readonly Dictionary<string,string> names = new Dictionary<string,string>();
    static readonly Regex Marks = new Regex(@"\p{Mn}",RegexOptions.Compiled);
    static readonly Regex Spaces = new Regex(@"\s+",RegexOptions.Compiled);
    static string Fold(string s)=>Marks.Replace(s.Normalize(NormalizationForm.FormD),"").ToLowerInvariant();

    public Guide(string folder,string topics)
    {
        file=Path.Combine(folder,Code=="pt" ? "favorites-pt.txt" : "favorites-"+Code+".txt");
        foreach(var item in topics.Split('|')){
            var folded=Fold(item);
            names[folded]=item;
            names[folded.Replace('-',' ')]=item;
            names[Regex.Replace(folded,@"\s+(?:de|da|do|dos|das)\s+"," ")]=item;
        }
        if(Code=="pt"){
        foreach(var item in new[]{"lendarios","peixes lendarios","peixe lendario","peixes lendario","lendarias"})
            names[item]="Peixes lendários";
        names["npc"]="Aldeões";
        names["npcs"]="Aldeões";
        names["ancient fruit"]=names["fruta antiga"]="Fruta Antiga";
        names["ancient seed"]=names["semente antiga"]="Semente Antiga";
        names["glacierfish"]="Peixe-gelo";
        names["crimsonfish"]="Peixe-carmim";
        names["angler"]="Tamboril";
        names["mutant carp"]="Carpa mutante";
        names["legend"]="Lenda";
        names["skull cavern"]="Caverna da Caveira";
        names["hardwood"]="Madeira de lei";
        names["community center"]="Centro Comunitário";
        names["iridium ore"]="Minério de irídio";
        names["ginger island"]="Ilha Gengibre";
        names["greenhouse"]="Estufa";
        names["prismatic shard"]=names["fragmento prismatico"]="Fragmento Prismático";
        }
        try {
            if(File.Exists(file))foreach(var line in File.ReadLines(file).Take(100))
                if(Article(line)!=null && !stars.Contains(line))stars.Add(line);
        } catch(IOException){} catch(UnauthorizedAccessException){}
    }

    public IEnumerable<string> Suggestions=>names.Keys.Concat(names.Values).Distinct(StringComparer.OrdinalIgnoreCase);
    public string Fix(string input){
        var q=Spaces.Replace(input," ").Trim();
        if(names.TryGetValue(Fold(q),out var full))return full;
        if(Code!="pt")return q;
        var words=q.Split(' ');
        for(int i=0;i<words.Length;i++)
            if(names.TryGetValue(Fold(words[i]),out var name) && !name.Contains(" "))
                words[i]=name.ToLowerInvariant();
        return string.Join(" ",words);
    }

    // Never retain query strings, Google links, account pages or chat.
    public static string Article(string url){
        if(!Uri.TryCreate(url,UriKind.Absolute,out var u) || u.Scheme!="https" ||
           !PanelWiki.WikiHost(u) || !u.IsDefaultPort || u.UserInfo.Length!=0 || u.Query.Length!=0 ||
           u.AbsolutePath.Length<2 || u.AbsolutePath.Length>480 || u.AbsolutePath.StartsWith("/mediawiki/",StringComparison.OrdinalIgnoreCase) ||
           Uri.UnescapeDataString(u.AbsolutePath).Contains(":"))return null;
        return u.GetLeftPart(UriPartial.Path);
    }
    public bool Starred(string url)=>stars.Contains(url);
    public bool Toggle(string url){
        var article=Article(url);
        if(article==null)return false;
        var next=new List<string>(stars);
        if(!next.Remove(article)){
            if(next.Count>=100)return false;
            next.Insert(0,article);
        }
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(file));
            File.WriteAllLines(file,next);
            stars.Clear();stars.AddRange(next);
            return true;
        }catch(IOException){return false;}catch(UnauthorizedAccessException){return false;}
    }
    public void Visit(string url){
        string key=Article(url);
        if(key==null)return;
        recent.Remove(key);recent.Insert(0,key);
        if(recent.Count>6)recent.RemoveAt(6);
    }
    static string List(string label,IEnumerable<string> entries){
        var links=new StringBuilder();
        foreach(string link in entries){
            string name=Uri.UnescapeDataString(new Uri(link).AbsolutePath.Substring(1)).Replace('_',' ');
            links.Append("<a href=\"").Append(WebUtility.HtmlEncode(link)).Append("\">")
                 .Append(WebUtility.HtmlEncode(name)).Append("</a>");
        }
        return links.Length==0 ? "" : "<section><h2>"+label+"</h2>"+links+"</section>";
    }
    public string Shelf()=>List(T(5),stars)+List(T(6),recent.Where(url=>!stars.Contains(url)));
}

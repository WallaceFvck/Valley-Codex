using System;
using System.Collections.Generic;

// Shared by the SMAPI mod and its standalone WebView2 panel.
internal static class Language
{
    // Title, Home, Search, Owl, intro, favorites, recent, index, sections, back, target hint, prompt,
    // then wiki paths for crops, fishing, villagers, mines, cooking, animals, calendar, bundles, fish and pumpkin.
    static readonly Dictionary<string,string[]> Text = new Dictionary<string,string[]>()
    {
        ["en"] = "Valley Codex|Home|Search|Valley Owl|Search above or choose a topic|Favorites|Recent|Index|On this page|Back|Point at an item, character or object|Ask about the valley|Crops|Fishing|Villagers|The_Mines|Cooking|Animals|Calendar|Bundles|Fish|Pumpkin".Split('|'),
        ["pt"] = "Valley Codex|Início|Buscar|Coruja do Vale|Pesquise acima ou escolha um assunto|Favoritos|Nesta sessão|Índice|Nesta página|Voltar|Aponte para um item, personagem ou objeto|Qual é sua dúvida sobre o Vale?|Lavouras|Pesca|Aldeões|Minas|Culinária|Animais|Calendário|Conjuntos|Peixes|Abóbora".Split('|'),
        ["de"] = "Valley Codex|Start|Suche|Taleule|Suche oben oder wähle ein Thema|Favoriten|Zuletzt|Index|Auf dieser Seite|Zurück|Zeige auf einen Gegenstand oder eine Figur|Frag etwas über das Tal|Nutzpflanzen|Fischen|Dorfbewohner|Minen|Kochen|Tiere|Kalender|Bündel|Fisch|Kürbis".Split('|'),
        ["es"] = "Valley Codex|Inicio|Buscar|Búho del Valle|Busca arriba o elige un tema|Favoritos|Recientes|Índice|En esta página|Volver|Señala un objeto o personaje|Pregunta sobre el valle|Cultivos|Pesca|Aldeanos|Las_minas|Cocina|Animales|Calendario|Lotes|Pescados|Calabaza".Split('|'),
        ["fr"] = "Valley Codex|Accueil|Chercher|Hibou de la vallée|Recherchez ou choisissez un thème|Favoris|Récents|Index|Sur cette page|Retour|Pointez un objet ou un personnage|Posez une question sur la vallée|Récoltes|Pêche|Villageois|Mines|Cuisine|Animaux|Calendrier|Paquets|Poisson|Citrouille".Split('|'),
        ["it"] = "Valley Codex|Inizio|Cerca|Gufo della Valle|Cerca in alto o scegli un argomento|Preferiti|Recenti|Indice|In questa pagina|Indietro|Indica un oggetto o un personaggio|Fai una domanda sulla valle|Colture|Pesca|Abitanti_del_villaggio|Le_miniere|Cucina|Animali|Calendario|Pacchetti|Pesce|Zucca".Split('|'),
        ["ja"] = "Valley Codex|ホーム|検索|谷のフクロウ|上で検索するか、項目を選んでください|お気に入り|最近のページ|目次|このページ|戻る|アイテムや人物にカーソルを合わせてください|谷について質問する|作物|釣り|住人|鉱山|料理|動物|カレンダー|バンドル|魚|カボチャ".Split('|'),
        ["ko"] = "Valley Codex|홈|검색|계곡의 부엉이|위에서 검색하거나 주제를 선택하세요|즐겨찾기|최근 문서|목차|이 페이지|돌아가기|아이템이나 인물에 커서를 올리세요|계곡에 대해 질문하세요|작물|낚시|마을_사람들|광산|요리|동물|달력|꾸러미|생선|호박".Split('|'),
        ["hu"] = "Valley Codex|Kezdőlap|Keresés|A völgy baglya|Keress fent vagy válassz témát|Kedvencek|Legutóbbi|Tartalom|Ezen az oldalon|Vissza|Mutass egy tárgyra vagy szereplőre|Kérdezz a völgyről|Termések|Horgászás|Falusiak|Bányák|Főzés|Állatok|Naptár|Csomagok|Hal|Tök".Split('|'),
        ["ru"] = "Valley Codex|Домой|Поиск|Сова долины|Введите запрос или выберите тему|Избранное|Недавние|Разделы|На странице|Назад|Наведите курсор на предмет или персонажа|Задайте вопрос о долине|Культуры|Рыбная_ловля|Жители_деревни|Шахта|Готовка|Животные|Календарь|Узелки|Рыба|Тыква".Split('|'),
        ["tr"] = "Valley Codex|Ana sayfa|Ara|Vadi Baykuşu|Yukarıda ara veya bir konu seç|Favoriler|Son sayfalar|Dizin|Bu sayfada|Geri|Bir eşya veya karakterin üzerine gel|Vadi hakkında soru sor|Ekinler|Balıkçılık|Kasabalılar|Madenler|Yemek Pişirme|Hayvanlar|Takvim|Yığınlar|Balıklar|Bal_Kabağı".Split('|'),
        ["zh"] = "Valley Codex|首页|搜索|山谷猫头鹰|在上方搜索或选择主题|收藏|最近浏览|目录|本页内容|返回|请将鼠标悬停在物品或角色上|询问有关山谷的问题|农作物|钓鱼|居民|矿井|烹饪|动物|日历|收集包|鱼|南瓜".Split('|'),
    };

    public static string Resolve(string locale)
    {
        var key = (locale ?? "").Trim().Split('-', '_')[0].ToLowerInvariant();
        return Text.ContainsKey(key) ? key : "en";
    }

    public static string Code { get; private set; } = "en";
    public static bool IsFallback { get; private set; }
    public static void Select(string locale)
    {
        Code = Resolve(locale);
        IsFallback = Code=="en" && !string.Equals((locale ?? "").Trim().Split('-', '_')[0],"en",StringComparison.OrdinalIgnoreCase);
    }
    public static string T(int index) => Text[Code][index].Replace('_',' ');
    public static string Origin => "https://" + (Code == "en" ? "" : Code + ".") + "stardewvalleywiki.com/";
    public static string Google => Code == "pt" ? "pt-BR" : Code == "zh" ? "zh-CN" : Code;

    // Only used for world objects without a localized display name.
    static readonly Dictionary<string,string[]> Targets = new Dictionary<string,string[]>()
    {
        ["pt"] = "Crianças|Animal de estimação|Cavalo|Carvalho|Ácer|Pinheiro|Palmeira|Árvore de cogumelo|Mogno|Árvore da chuva verde|Árvore mística|Árvore|Grama|Arbusto|Solo arado|Pisos e caminhos|Plantações gigantes|Toco grande|Tronco grande|Meteorito|Arbusto da chuva verde|Rocha grande".Split('|'),
        ["en"] = "Children|Pets|Horse|Oak Tree|Maple Tree|Pine Tree|Palm Tree|Mushroom Tree|Mahogany Tree|Green Rain Trees|Mystic Tree|Trees|Grass|Bushes|Hoe|Crafting|Giant Crops|Large Stump|Large Log|Meteorite|Green Rain|Boulder".Split('|'),
        ["de"] = "Kinder|Haustiere|Pferd|Eiche|Ahorn|Kiefer|Palme|Pilzbaum|Mahagonibaum|Grüner Regen|Mystischer Baum|Bäume|Gras|Busch|Hacke|Herstellung|Riesenpflanzen|Großer Baumstumpf|Großer Baumstamm|Meteorit|Grüner Regen|Felsbrocken".Split('|'),
        ["es"] = "Niños|Mascotas|Caballo|Roble|Arce|Pino|Palmera|Árbol seta|Caoba|Lluvia verde|Árbol místico|Árboles|Hierba|Arbusto|Azada|Fabricación|Cultivos gigantes|Tocón grande|Tronco grande|Meteorito|Lluvia verde|Roca".Split('|'),
        ["fr"] = "Enfants|Animaux de compagnie|Cheval|Chêne|Érable|Pin|Palmier|Arbre champignon|Acajou|Pluie verte|Arbre mystique|Arbres|Herbe|Buisson|Houe|Artisanat|Cultures géantes|Grande souche|Grand tronc|Météorite|Pluie verte|Rocher".Split('|'),
        ["it"] = "Figli|Animali domestici|Cavallo|Quercia|Acero|Pino|Palma|Albero fungo|Mogano|Pioggia verde|Albero mistico|Alberi|Erba|Cespuglio|Zappa|Fabbricazione|Colture giganti|Ceppo grande|Tronco grande|Meteorite|Pioggia verde|Masso".Split('|'),
        ["ja"] = "子供|ペット|ウマ|オークの木|カエデの木|マツの木|ヤシの木|キノコの木|マホガニーの木|緑の雨|神秘の木|木|牧草|茂み|クワ|クラフト|巨大作物|大きな切り株|大きな丸太|隕石|緑の雨|大岩".Split('|'),
        ["ko"] = "아이|애완동물|말|참나무|단풍나무|소나무|야자수|버섯 나무|마호가니 나무|초록비|신비한 나무|나무|잔디|덤불|괭이|제작|거대 작물|큰 그루터기|큰 통나무|운석|초록비|바위".Split('|'),
        ["hu"] = "Gyerekek|Háziállatok|Ló|Tölgyfa|Juharfa|Fenyőfa|Pálmafa|Gombafa|Mahagónifa|Zöld eső|Misztikus fa|Fák|Fű|Bokor|Kapa|Barkácsolás|Óriás termések|Nagy tuskó|Nagy rönk|Meteorit|Zöld eső|Szikla".Split('|'),
        ["ru"] = "Дети|Питомцы|Лошадь|Дуб|Клён|Сосна|Пальма|Грибное дерево|Красное дерево|Зелёный дождь|Мистическое дерево|Деревья|Трава|Куст|Мотыга|Ремесло|Гигантские культуры|Большой пень|Большое бревно|Метеорит|Зелёный дождь|Валун".Split('|'),
        ["tr"] = "Çocuklar|Evcil hayvanlar|At|Meşe ağacı|Akçaağaç|Çam ağacı|Palmiye|Mantar ağacı|Maun ağacı|Yeşil yağmur|Mistik ağaç|Ağaçlar|Çimen|Çalı|Çapa|Üretim|Dev ekinler|Büyük kütük|Büyük tomruk|Göktaşı|Yeşil yağmur|Kaya".Split('|'),
        ["zh"] = "孩子|宠物|马|橡树|枫树|松树|棕榈树|蘑菇树|桃花心木树|绿雨|神秘树|树木|草|灌木|锄头|打造|巨大作物|大树桩|大圆木|陨石|绿雨|巨石".Split('|'),
    };
    public static string Target(int index) => Targets[Code][index];
}

/**
 * ============================================================
 * PARAMÈTRES DE LA CARTE BATCH COOKING — FÉE MAISON
 * ============================================================
 *
 * Ce fichier contient tout ce qui doit rester facilement
 * modifiable :
 *
 * - identité de l’entreprise ;
 * - coordonnées ;
 * - saison ;
 * - textes ;
 * - couleurs ;
 * - logo et filigrane ;
 * - catégories ;
 * - recettes ;
 * - pictogrammes associés aux recettes.
 *
 * Pour modifier la carte :
 * 1. changer uniquement les valeurs de ce fichier ;
 * 2. enregistrer avec Ctrl + S ;
 * 3. actualiser la page dans Chrome.
 *
 * La mise en page se trouve dans style.css.
 * La génération du contenu se trouve dans index.html.
 * ============================================================
 */

window.menuConfig = {
  /**
   * ----------------------------------------------------------
   * IDENTITÉ DE FÉE MAISON
   * ----------------------------------------------------------
   */
  business: {
    name: "Fée Maison",
    activity: "Cuisinière à domicile",
    service: "Batch cooking",

    phone: "06 84 88 61 11",
    email: "feemaison.lannion@gmail.com",
    website: "www.feemaisonlannion.fr",

    /**
     * Facultatif :
     * ajouter ici l’adresse complète si tu souhaites l’afficher.
     */
    address: "",

    /**
     * Le logo principal peut être affiché en pied de page.
     * Modifie simplement le chemin si le fichier change de nom.
     */
    logoUrl:
      "/images/logo/cuisiniere-transparente.png",

    /**
     * Illustration utilisée comme filigrane sur toute la page.
     *
     * Le meilleur résultat est obtenu avec :
     * - une image PNG transparente ;
     * - uniquement le dessin de la cuisinière ;
     * - sans texte ;
     * - sans fond coloré.
     */
    watermarkUrl:
      "/images/logo/fee-maison-cuisiniere-filigrane.png",
  },

  /**
   * ----------------------------------------------------------
   * INFORMATIONS GÉNÉRALES DE LA CARTE
   * ----------------------------------------------------------
   */
  booklet: {
    title: "Fée Maison",

    topLabel: "Fée Maison • Batch cooking à domicile",

    slogan: "Une cuisine sur mesure pour savourer votre quotidien !",

    menuTitle: "Carte des plats",

    season: "Décembre et Janvier 2027",

    introduction:
      "Des repas faits maison, préparés chez vous avec des produits bruts, locaux et de saison, adaptés à vos envies et à vos habitudes alimentaires",

    personalizationText:
      "Chaque menu est personnalisable selon vos goûts, vos envies et votre organisation familiale.",

    seasonalNote:
      "Les recettes évoluent au fil des saisons, des arrivages et des produits disponibles.",
  },

  /**
   * ----------------------------------------------------------
   * CHARTE GRAPHIQUE
   * ----------------------------------------------------------
   *
   * Toutes les couleurs du document sont centralisées ici.
   * Tu pourras donc changer l’ambiance de la carte sans toucher
   * au fichier CSS.
   */
  colors: {
    burgundy: "#7F1F20",
    burgundyDark: "#651718",
    burgundySoft: "#A84B4C",

    cream: "#F7E4D6",
    creamLight: "#FFF9F4",
    creamSoft: "#FBEFE6",

    duckBlue: "#18727D",
    duckBlueLight: "#E8F3F3",

    gold: "#C99D5D",
    goldLight: "#E8CFAB",

    green: "#6E8B4E",
    greenLight: "#EDF3E8",

    text: "#3E2E2A",
    textSoft: "#725F58",

    white: "#FFFFFF",
  },

  /**
   * ----------------------------------------------------------
   * PARAMÈTRES DU FILIGRANE
   * ----------------------------------------------------------
   *
   * opacity :
   * - 0.03 = très discret ;
   * - 0.05 = discret ;
   * - 0.08 = visible ;
   * - 0.10 = assez marqué.
   *
   * Les valeurs de position et de taille seront utilisées
   * par le fichier CSS.
   */
  watermark: {
    enabled: true,
    opacity: 0.248,
    width: "175mm",
    positionX: "center",
    positionY: "54%",
  },

  /**
   * ----------------------------------------------------------
   * LIBELLÉS DES PICTOGRAMMES
   * ----------------------------------------------------------
   *
   * Les pictogrammes sont affichés automatiquement selon les
   * tags présents dans chaque recette.
   */
  tagLabels: {
    veggie: {
      label: "Spécial végé",
      symbol: "🌿",
      cssClass: "veggie",
    },

    cold: {
      label: "Repas froid",
      symbol: "☀️",
      cssClass: "cold",
    },

    freezer: {
      label: "Compatible congélation",
      symbol: "❄️",
      cssClass: "freezer",
    },

    spicy: {
      label: "Peut être plus relevé sur demande",
      symbol: "🌶️",
      cssClass: "spicy",
    },

    bestseller: {
      label: "Best seller",
      symbol: " ", /* symbol: "⭐",  */
      cssClass: "bestseller",
    },
  },

  /**
   * ----------------------------------------------------------
   * ORDRE ET CONTENU DES CATÉGORIES
   * ----------------------------------------------------------
   *
   * Pour changer l’ordre des catégories :
   * déplacer simplement les blocs ci-dessous.
   *
   * Pour ajouter une recette :
   *
   * {
   *   name: "Nom de la recette",
   *   tags: ["veggie", "freezer"]
   * }
   *
   * Tags disponibles :
   * - veggie
   * - cold
   * - freezer
   * - spicy
   * - bestseller
   */
  categories: [
    {
      id: "best-sellers",

      title: "Best sellers",

      icon: "☆",

      column: "left",

      recipes: [
        {
          name: "Parmentier aux deux poissons (saumon et cabillaud)",
          tags: ["bestseller"],
        },

        {
          name: "Tagliatelles aux poireaux, Parmesan et Coppa (façon \"carbonanara\")",
          tags: ["bestseller"],
        },

        {
          name: "Shitakés sauce normande (crème, cidre et champignons) et purée de céleri",
          tags: ["bestseller", "veggie"],
        },

        {
          name: "Crumble salé de poulet et légumes (potimarron, pommes de terre et carottes)",
          tags: ["bestseller"],
        },
        
      ],
    },

    {
      id: "viandes-poissons",

      title: "Viandes & poissons",

      icon: "◇",

      column: "right",

      recipes: [
        {
          name:
            "Carbonade de boeuf et tagliatelles",
          tags: [],
        },

        {
          name:
            "Pavé de truite, purée de patates douces et sauce de chou-fleur à la moutarde",
          tags: [],
        },

        {
          name: "Poulet Yassa (oignons, citron, moutarde) et riz",
          tags: [],
        },

        {
          name: "Saucisses lentilles",
          tags: [],
        },

        {
          name: "Blanquette de veau et riz",
          tags: [],
        },
      ],
    },

    {
      id: "quiches",

      title: "Quiches (pâte maison)",

      icon: "◒",

      column: "left",

      recipes: [
        {
          name:
            "Quiche lorraine (lardons et fromage)",
          tags: [],
        },

        {
          name: "Quiche aux épinards et saumon",
          tags: [],
        },

        {
          name:
            "Quiche au potimarron et bleu d'Auvergne",
          tags: ["veggie"],
        },

        {
          name:
            "Quiche aux poireaux et fromage de chèvre",
          tags: ["veggie"],
        },

      ],
    },

    {
      id: "gratins-lasagnes",

      title: "Gratins & lasagnes",

      icon: "▦",

      column: "right",

      recipes: [
        {
          name:
            "Lasagnes de Butternut et fromage à raclette",
          tags: ["veggie"],
        },

        {
          name: "Tartiflette aux lardons et Reblochon",
          tags: [],
        },

        {
          name:
            "Mac and cheese (pâtes au cheddar et sauce béchamel)",
          tags: ["veggie"],
        },

        {
          name:
            "Roulés de poireaux au jambon et béchamel",
          tags: [],
        },

       
      ],
    },

    {
      id: "desserts",

      title: "Desserts",

      icon: "✦",

      column: "right",

      recipes: [
        {
          name: "Crumble aux pommes",
          tags: [],
        },

        {
          name: "Gâteau moelleux au chocolat recouvert de ganache",
          tags: [],
        },

        {
          name: "Mousse au chocolat",
          tags: [],
        },

        {
          name: "Tiramisu",
          tags: [],
        },

        
      ],
    },


    {
      id: "categorie-suppl",

      title: "Des légumes... ",

      icon: "✦",

      column: "left",

      recipes: [
        {
          name: "Crumble de potimarrons et légumes racines (panais, carottes) au chèvre et noisettes",
          tags: ["veggie"],
        },
        {
          name: "Soupe épaisse de butternut et châtaignes",
          tags: ["veggie"],
        },

        
      ],
    },

  ],

  /**
   * ----------------------------------------------------------
   * LÉGENDE DES PICTOGRAMMES
   * ----------------------------------------------------------
   *
   * Mettre enabled à false pour masquer complètement la légende.
   *
   * L’ordre des éléments dans "items" détermine leur ordre
   * d’affichage dans le document.
   */
  legend: {
    enabled: true,

    items: [
      "veggie",
     /* "cold", */
      "spicy",
     /* "freezer",*/
     /* "bestseller", */
      
    ],
  },

  /**
   * ----------------------------------------------------------
   * OPTIONS D’AFFICHAGE
   * ----------------------------------------------------------
   */
  display: {
    showLogoInFooter: true,

    showWatermark: true,

    showContactIcons: true,

    showRecipeBullets: true,

    showCategoryIcons: true,

    showLegend: true,
  },
};
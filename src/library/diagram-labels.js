// Only words drawn by the template go through this dictionary. Supplied text stays verbatim.
const labels = {
  "Total": {
    "zh-Hans": "总分",
    "de": "Summe",
    "es": "Total",
    "fr": "Total",
    "pt-BR": "Total",
    "ja": "合計"
  },
  "Schematic shape": {
    "zh-Hans": "形状仅供示意",
    "de": "Form nicht maßstäblich",
    "es": "Forma sin escala",
    "fr": "Forme sans échelle",
    "pt-BR": "Forma sem escala",
    "ja": "形状は模式図"
  },
  "Schematic areas": {
    "zh-Hans": "面积不代表数值",
    "de": "Flächen nicht maßstäblich",
    "es": "Áreas sin escala",
    "fr": "Aires sans échelle",
    "pt-BR": "Áreas sem escala",
    "ja": "面積は値を表しません"
  },
  "Only": {
    "zh-Hans": "独有",
    "de": "Nur hier",
    "es": "Exclusivo",
    "fr": "Uniquement",
    "pt-BR": "Exclusivo",
    "ja": "固有"
  },
  "Shared": {
    "zh-Hans": "共有",
    "de": "Gemeinsam",
    "es": "En común",
    "fr": "En commun",
    "pt-BR": "Em comum",
    "ja": "共通"
  },
  "Both sets": {
    "zh-Hans": "两者共有",
    "de": "Beide Mengen",
    "es": "Ambos conjuntos",
    "fr": "Les deux ensembles",
    "pt-BR": "Ambos os conjuntos",
    "ja": "両方の集合"
  },
  "Ordinal feelings": {
    "zh-Hans": "感受等级",
    "de": "Stimmungsskala",
    "es": "Escala de ánimo",
    "fr": "Échelle des émotions",
    "pt-BR": "Escala de emoções",
    "ja": "感情の段階"
  },
  "Very negative": {
    "zh-Hans": "很不满意",
    "de": "Sehr negativ",
    "es": "Muy negativo",
    "fr": "Très négatif",
    "pt-BR": "Muito negativa",
    "ja": "とても不満"
  },
  "Negative": {
    "zh-Hans": "不满意",
    "de": "Negativ",
    "es": "Negativo",
    "fr": "Négatif",
    "pt-BR": "Negativa",
    "ja": "不満"
  },
  "Neutral": {
    "zh-Hans": "一般",
    "de": "Neutral",
    "es": "Neutral",
    "fr": "Neutre",
    "pt-BR": "Neutra",
    "ja": "どちらでもない"
  },
  "Positive": {
    "zh-Hans": "满意",
    "de": "Positiv",
    "es": "Positivo",
    "fr": "Positif",
    "pt-BR": "Positiva",
    "ja": "満足"
  },
  "Very positive": {
    "zh-Hans": "很满意",
    "de": "Sehr positiv",
    "es": "Muy positivo",
    "fr": "Très positif",
    "pt-BR": "Muito positiva",
    "ja": "とても満足"
  },
  "Missing observations": {
    "zh-Hans": "缺少反馈",
    "de": "Fehlende Angaben",
    "es": "Datos ausentes",
    "fr": "Données manquantes",
    "pt-BR": "Dados ausentes",
    "ja": "記録のない段階"
  },
  "Not supplied": {
    "zh-Hans": "未提供",
    "de": "Keine Angabe",
    "es": "Sin datos",
    "fr": "Non renseigné",
    "pt-BR": "Sem dados",
    "ja": "記録なし"
  },
  "Leg {number}": {
    "zh-Hans": "第 {number} 段",
    "de": "Etappe {number}",
    "es": "Tramo {number}",
    "fr": "Étape {number}",
    "pt-BR": "Trecho {number}",
    "ja": "区間 {number}"
  },
  "{from} to {to}": {
    "zh-Hans": "{from} 至 {to}",
    "de": "{from} nach {to}",
    "es": "De {from} a {to}",
    "fr": "De {from} à {to}",
    "pt-BR": "De {from} a {to}",
    "ja": "{from} から {to} まで"
  },
  "Endpoints are close at this globe scale": {
    "zh-Hans": "此比例尺下，起点和终点很近",
    "de": "Die Endpunkte liegen in diesem Maßstab nah beieinander",
    "es": "A esta escala, los dos puntos están muy cerca",
    "fr": "À cette échelle, les deux points sont proches",
    "pt-BR": "Nesta escala, os pontos ficam próximos",
    "ja": "この縮尺では出発地と到着地が近接します"
  },
  "VS": {
    "zh-Hans": "对比",
    "de": "VS",
    "es": "VS",
    "fr": "VS",
    "pt-BR": "VS",
    "ja": "対比"
  },
  "Equal-width periods; start and end periods are included. Touching or overlapping work uses separate tracks.": {
    "zh-Hans": "各时段等宽，包含起始和结束时段。时间相接或重叠的工作分行显示。",
    "de": "Alle Zeiträume sind gleich breit. Anfang und Ende zählen mit. Angrenzende oder überlappende Aufgaben stehen in eigenen Zeilen.",
    "es": "Los períodos tienen el mismo ancho e incluyen el inicio y el fin. Las tareas contiguas o simultáneas ocupan filas distintas.",
    "fr": "Les périodes ont la même largeur. Les périodes de début et de fin sont incluses. Les tâches qui se touchent ou se chevauchent occupent des lignes distinctes.",
    "pt-BR": "Os períodos têm a mesma largura e incluem o início e o fim. Tarefas contíguas ou simultâneas aparecem em linhas separadas.",
    "ja": "各期間は等幅で、開始と終了の期間を含みます。期間が接する作業や重なる作業は別の行に表示します。"
  }
};

export function diagramLabels(language) {
  return (key, values) => {
    const text = labels[key]?.[language] ?? key;
    if (!values) return text;
    return text.replace(/\{(\w+)\}/g, (_, field) => values[field]);
  };
}

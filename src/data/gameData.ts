import {
  AbilityDef,
  CampaignContinuity,
  Chapter1Progress,
  CharacterId,
  CharacterProfile,
  CraftingRecipe,
  DialogueNode,
  EnvironmentalTarget,
  EscapeSequenceConfig,
  GameSettings,
  GenericMissionDef,
  InventoryItemDef,
  InventorySlot,
  MissionObjective,
  NarrativeBeat,
  SurvivalStats,
  WorldPoint,
} from '../types/game';

export const GAME_ASSETS = {
  titleBackdrop: '/src/assets/images/title_amazon_rainforest_1795910119637.jpg',
  portraitIara: '/src/assets/images/portrait_iara_1795910119435.jpg',
  portraitTaina: '/src/assets/images/portrait_taina_1795910120720.jpg',
  threatMapinguari: '/src/assets/images/threat_mapinguari_1795910119151.jpg',
} as const;

export const MAX_CARRY_WEIGHT = 18.0; // kg
export const MAX_INVENTORY_SLOTS = 14;

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  ambientVolume: 0.8,
  muted: false,
  graphicsQuality: 'high',
  rainEnabled: true,
  fogDensity: 1.0,
  cameraSensitivity: 1.0,
  touchControlsMode: 'auto',
};

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  iara: {
    id: 'iara',
    name: 'Iara',
    title: 'Curandeira Cabocla',
    origin: 'Igarapé do Tarumã · Alto Solimões',
    portraitUrl: GAME_ASSETS.portraitIara,
    accentColor: '#c89b4b',
    shortDescription:
      'Conhecedora das ervas da várzea, rezas antigas e rituais de fumaça e proteção espiritual contra assombros da mata.',
    backstory:
      'Criada entre seringueiros e benzedeiras às margens do Solimões, Iara percorreu dezenas de colocações tratando febres e terrores noturnos. Quando o Seringal Esperança silenciou sob a névoa, partiu com sua lamparina, óleos de andiroba e copaíba para proteger a vida na mata.',
    signatureSkillName: 'Rituais da Várzea e Barreira Mística',
    signatureSkillDesc:
      'Domina infusões curativas, fumaça protetora que oculta o cheiro, barreira mística temporária e visão de rastros sobrenaturais.',
    startingTool: 'Cajado de Benzedeira, Lamparina e Alforje Botânico',
    attributes: {
      vigor: 68,
      botany: 95,
      agility: 72,
      spirit: 92,
    },
    baseStats: {
      maxHealth: 100,
      maxStamina: 95,
      maxHydration: 100,
      maxSanity: 115,
      moveSpeed: 5.4,
    },
  },
  taina: {
    id: 'taina',
    name: 'Tainá',
    title: 'Guerreira Indígena',
    origin: 'Território Ancestral do Purus',
    portraitUrl: GAME_ASSETS.portraitTaina,
    accentColor: '#5ea87b',
    shortDescription:
      'Rastreadora incansável que lê o vento nas folhas, dispara flechas de taquara e usa o ambiente para escapar do Mapinguari.',
    backstory:
      'Guardiã das trilhas antigas do Purus, Tainá testemunhou a invasão dos patrões da borracha romper o pacto silencioso com a floresta. Com seu arco de paxiúba, reflexos rápidos e conhecimento do terreno, enfrenta a fúria do Mapinguari sem jamais subestimar a fera.',
    signatureSkillName: 'Arco de Paxiúba e Esquiva Ágil',
    signatureSkillDesc:
      'Pode mirar, disparar flechas táticas contra colmeias e potes de resina, esquivar de investidas e defender golpes com o arco.',
    startingTool: 'Arco de Paxiúba, Aljava de Taquara e Lamparina',
    attributes: {
      vigor: 88,
      botany: 74,
      agility: 96,
      spirit: 84,
    },
    baseStats: {
      maxHealth: 115,
      maxStamina: 120,
      maxHydration: 105,
      maxSanity: 100,
      moveSpeed: 6.1,
    },
  },
};

export const INVENTORY_ITEMS: Record<string, InventoryItemDef> = {
  arco_paxiuba: {
    id: 'arco_paxiuba',
    name: 'Arco de Paxiúba',
    category: 'arma',
    description: 'Arco entalhado em madeira resistente da várzea. Usado para disparos táticos e defesa.',
    weight: 1.4,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  cajado_encante: {
    id: 'cajado_encante',
    name: 'Cajado de Benzedeira',
    category: 'arma',
    description: 'Galho de cumaru gravado com sinais protetores para canalizar rituais.',
    weight: 1.1,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  faca_seringueiro: {
    id: 'faca_seringueiro',
    name: 'Faca de Seringueiro',
    category: 'arma',
    description: 'Lâmina curva usada para sangrar troncos e cortar cipós densos.',
    weight: 0.6,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  flecha_taquara: {
    id: 'flecha_taquara',
    name: 'Flechas de Taquara',
    category: 'municao',
    description: 'Flechas leves com ponta de madeira endurecida ao fogo. Atraem atenção ou derrubam perigos ambientais.',
    weight: 0.08,
    maxStack: 20,
    usable: false,
    discardable: true,
  },
  ervas_medicinais: {
    id: 'ervas_medicinais',
    name: 'Ervas Medicinais',
    category: 'planta_medicinal',
    description: 'Preparado fresco de folhas da floresta. Restaura Saúde e acalma a Lucidez.',
    weight: 0.25,
    maxStack: 10,
    usable: true,
    discardable: true,
  },
  andiroba: {
    id: 'andiroba',
    name: 'Semente de Andiroba',
    category: 'planta_medicinal',
    description: 'Óleo amargo que afasta pragas, alivia dores e alimenta rituais de fumaça protetora.',
    weight: 0.2,
    maxStack: 10,
    usable: true,
    discardable: true,
  },
  copaiba: {
    id: 'copaiba',
    name: 'Seiva de Copaíba',
    category: 'planta_medicinal',
    description: 'Bálsamo cicatrizante poderoso extraído do tronco. Essencial para a Barreira Mística e cura profunda.',
    weight: 0.3,
    maxStack: 8,
    usable: true,
    discardable: true,
  },
  jambu: {
    id: 'jambu',
    name: 'Folhas de Jambu',
    category: 'planta_medicinal',
    description: 'Erva vibrante que desperta os sentidos, restaurando Fôlego e Lucidez imediatamente.',
    weight: 0.18,
    maxStack: 10,
    usable: true,
    discardable: true,
  },
  latex_bruto: {
    id: 'latex_bruto',
    name: 'Látex Bruto',
    category: 'material',
    description: 'Seiva coagulada da seringueira. Usada na vedação de flechas e selos rituais.',
    weight: 0.45,
    maxStack: 12,
    usable: false,
    discardable: true,
  },
  oleo_querosene: {
    id: 'oleo_querosene',
    name: 'Óleo de Querosene',
    category: 'material',
    description: 'Combustível para manter a lamparina acesa na escuridão fechada (+45% de óleo).',
    weight: 0.5,
    maxStack: 6,
    usable: true,
    discardable: true,
  },
  cipo_madeira: {
    id: 'cipo_madeira',
    name: 'Cipó e Taquara',
    category: 'material',
    description: 'Fibras vegetais e hastes retas para fabricação rápida de flechas ou amarras.',
    weight: 0.35,
    maxStack: 12,
    usable: false,
    discardable: true,
  },
  diario_seringal: {
    id: 'diario_seringal',
    name: 'Caderno do Capataz',
    category: 'missao',
    description: 'Anotações manchadas de chuva relatando os primeiros urros do Mapinguari perto do igarapé.',
    weight: 0.2,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  amuleto_encante: {
    id: 'amuleto_encante',
    name: 'Pedra do Encante',
    category: 'missao',
    description: 'Talismã antigo coberto de musgo luminoso recolhido no marco ancestral.',
    weight: 0.3,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  mapa_fluvial: {
    id: 'mapa_fluvial',
    name: 'Mapa Fluvial do Rio das Almas',
    category: 'missao',
    description:
      'Carta ribeirinha traçada por Anselmo indicando São Miguel das Águas, o Igarapé dos Esquecidos, o acampamento de Firmino e a bacia submersa.',
    weight: 0.15,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  remo: {
    id: 'remo',
    name: 'Remo de Itaúba',
    category: 'arma',
    description:
      'Remo entalhado em madeira firme para conduzir a canoa nas correntezas escuras do Rio das Almas.',
    weight: 1.2,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  corda: {
    id: 'corda',
    name: 'Corda de Fibra de Piaçava',
    category: 'material',
    description:
      'Corda resistente usada para soltar trabalhadores amarrados, puxar relíquias submersas e atracar a canoa.',
    weight: 0.7,
    maxStack: 4,
    usable: false,
    discardable: true,
  },
  documentos_seringal: {
    id: 'documentos_seringal',
    name: 'Documentos de Coronel Firmino',
    category: 'missao',
    description:
      'Registros de dívidas, ordens de represamento do igarapé e menções ao "Coração do Encante".',
    weight: 0.25,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  fragmentos_simbolos: {
    id: 'fragmentos_simbolos',
    name: 'Fragmentos de Símbolos Antigos',
    category: 'missao',
    description:
      'Lascas de pedra submersa gravadas com espirais d’água. Maíra sabe interpretar seu significado.',
    weight: 0.4,
    maxStack: 4,
    usable: false,
    discardable: false,
  },
  amuletos_aguas: {
    id: 'amuletos_aguas',
    name: 'Amuleto das Águas',
    category: 'missao',
    description:
      'Talismã ribeirinho de concha e resina que acalma a lucidez e demonstra respeito à Cobra Grande.',
    weight: 0.25,
    maxStack: 3,
    usable: true,
    discardable: false,
  },
  farinha_mandioca: {
    id: 'farinha_mandioca',
    name: 'Farinha de Mandioca',
    category: 'alimento',
    description:
      'Alimento tradicional torrado na aldeia. Restaura sustento e vigor durante longas travessias.',
    weight: 0.35,
    maxStack: 8,
    usable: true,
    discardable: true,
  },
  peixe_seco: {
    id: 'peixe_seco',
    name: 'Peixe Seco da Várzea',
    category: 'alimento',
    description:
      'Peixe salgado preservado nas palafitas antes da mortandade do rio. Restaura Saúde, Fôlego e Sustento.',
    weight: 0.3,
    maxStack: 6,
    usable: true,
    discardable: true,
  },
  frutas_varzea: {
    id: 'frutas_varzea',
    name: 'Frutas de Cupuaçu e Açaí',
    category: 'alimento',
    description:
      'Polpa fresca colhida na mata alta. Restaura Água, Sustento e Fôlego.',
    weight: 0.25,
    maxStack: 8,
    usable: true,
    discardable: true,
  },
  semente_sumauma: {
    id: 'semente_sumauma',
    name: 'Semente Luminosa da Sumaúma',
    category: 'missao',
    description:
      'Semente ancestral colhida nos pilares do Santuário Primordial para restaurar o Coração do Encante.',
    weight: 0.2,
    maxStack: 4,
    usable: false,
    discardable: false,
  },
  coracao_encante: {
    id: 'coracao_encante',
    name: 'Coração do Encante',
    category: 'missao',
    description:
      'Relíquia viva da Amazônia que une a força do Mapinguari e da Cobra Grande em equilíbrio.',
    weight: 0.5,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  madeira_calafeto: {
    id: 'madeira_calafeto',
    name: 'Madeira e Breu de Calafeto',
    category: 'material',
    description:
      'Tábuas leves e breu vegetal usados para reparar o casco de canoas e embarcações durante fugas pelo rio.',
    weight: 0.45,
    maxStack: 10,
    usable: false,
    discardable: true,
  },
  chave_armazem: {
    id: 'chave_armazem',
    name: 'Chave do Armazém Central',
    category: 'missao',
    description:
      'Chave de latão pesada obtida no trapiche sul da Cidade da Borracha. Abre os arquivos de Coronel Firmino.',
    weight: 0.15,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  planos_firmino_cidade: {
    id: 'planos_firmino_cidade',
    name: 'Planos da Operação Encante',
    category: 'missao',
    description:
      'Cartas náuticas e ordens de Coronel Firmino detalhando a invasão ao território sagrado do Coração do Encante.',
    weight: 0.25,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  manifesto_porto: {
    id: 'manifesto_porto',
    name: 'Manifesto do Porto Fluvial',
    category: 'missao',
    description:
      'Lista de dívidas forjadas, trabalhadores explorados e cargas de pólvora embarcadas na Cidade da Borracha.',
    weight: 0.2,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  seiva_luminosa: {
    id: 'seiva_luminosa',
    name: 'Seiva Luminosa dos Encantados',
    category: 'planta_medicinal',
    description:
      'Resina azul-esmeralda colhida nas raízes antigas da Terra dos Encantados. Restaura Lucidez, Saúde e ilumina rituais.',
    weight: 0.22,
    maxStack: 8,
    usable: true,
    discardable: true,
  },
  cristal_encantado: {
    id: 'cristal_encantado',
    name: 'Cristal da Caverna Subterrânea',
    category: 'material',
    description:
      'Quartzo fosforescente das galerias inundadas. Auxilia na orientação sob a terra e acalma os Guardiões das Pedras.',
    weight: 0.35,
    maxStack: 6,
    usable: false,
    discardable: true,
  },
  totem_arua: {
    id: 'totem_arua',
    name: 'Sinal de Aruã (Guardião da Passagem)',
    category: 'missao',
    description:
      'Peça entalhada em pedra-sabão e raízes por Aruã. Demonstra respeito diante dos Guardiões das Pedras e do Guardião Antigo.',
    weight: 0.25,
    maxStack: 1,
    usable: false,
    discardable: false,
  },
  registros_encante: {
    id: 'registros_encante',
    name: 'Registros Antigos do Último Encante',
    category: 'missao',
    description:
      'Tábuas ancestrais e cartas de expedição que revelam o elo entre Mapinguari, Cobra Grande e o verdadeiro objetivo de Coronel Firmino.',
    weight: 0.3,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  planos_finais_firmino: {
    id: 'planos_finais_firmino',
    name: 'Ordens Finais de Coronel Firmino',
    category: 'missao',
    description:
      'Dossiê militar e mapas do acampamento avançado detalhando a captura do Coração do Encante e o bloqueio do santuário.',
    weight: 0.25,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  selo_ultimo_encante: {
    id: 'selo_ultimo_encante',
    name: 'Selo Vivo do Último Encante',
    category: 'missao',
    description:
      'Insígnia ancestral entregue por Aruã e Maíra que une a proteção da mata, das águas e das comunidades ribeirinhas.',
    weight: 0.2,
    maxStack: 1,
    usable: true,
    discardable: false,
  },
  erva_santuario: {
    id: 'erva_santuario',
    name: 'Folha Brilhante do Santuário',
    category: 'planta_medicinal',
    description:
      'Planta rara que cresce apenas ao redor do Coração do Encante. Restaura 45 de Saúde, 35 de Lucidez e acalma ferimentos graves.',
    weight: 0.2,
    maxStack: 8,
    usable: true,
    discardable: true,
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_ervas',
    outputItemId: 'ervas_medicinais',
    outputQty: 2,
    title: 'Cataplasma da Várzea',
    description: 'Combina folhas de jambu e andiroba para preparar ervas medicinais concentradas.',
    ingredients: [
      { itemId: 'jambu', quantity: 1 },
      { itemId: 'andiroba', quantity: 1 },
    ],
  },
  {
    id: 'craft_flechas',
    outputItemId: 'flecha_taquara',
    outputQty: 4,
    title: 'Conjunto de Flechas de Taquara',
    description: 'Amarra hastes de taquara e cipó com látex para repor munição do arco.',
    ingredients: [
      { itemId: 'cipo_madeira', quantity: 1 },
      { itemId: 'latex_bruto', quantity: 1 },
    ],
  },
  {
    id: 'craft_amuleto_aguas',
    outputItemId: 'amuletos_aguas',
    outputQty: 1,
    title: 'Amuleto das Águas',
    description: 'Une fragmentos antigos à seiva de copaíba para apaziguar o espírito das águas.',
    ingredients: [
      { itemId: 'fragmentos_simbolos', quantity: 1 },
      { itemId: 'copaiba', quantity: 1 },
    ],
  },
  {
    id: 'craft_provisao_viagem',
    outputItemId: 'peixe_seco',
    outputQty: 1,
    title: 'Ração de Travessia Fluvial',
    description: 'Combina farinha de mandioca e frutas frescas em provisão nutritiva para travessias.',
    ingredients: [
      { itemId: 'farinha_mandioca', quantity: 1 },
      { itemId: 'frutas_varzea', quantity: 1 },
    ],
  },
  {
    id: 'craft_calafeto_barco',
    outputItemId: 'madeira_calafeto',
    outputQty: 2,
    title: 'Kit de Calafeto para Embarcação',
    description: 'Une cipó, taquara e látex bruto para vedar furos no casco durante fugas fluviais.',
    ingredients: [
      { itemId: 'cipo_madeira', quantity: 1 },
      { itemId: 'latex_bruto', quantity: 1 },
    ],
  },
  {
    id: 'craft_elixir_encantado',
    outputItemId: 'seiva_luminosa',
    outputQty: 2,
    title: 'Infusão Luminosa dos Encantados',
    description: 'Combina jambu e copaíba em um preparado que acalma a mente e restaura a lucidez em cavernas.',
    ingredients: [
      { itemId: 'jambu', quantity: 1 },
      { itemId: 'copaiba', quantity: 1 },
    ],
  },
  {
    id: 'craft_unguento_ultimo',
    outputItemId: 'erva_santuario',
    outputQty: 2,
    title: 'Unguento Ancestral do Último Encante',
    description: 'Une Seiva Luminosa e Ervas Medicinais em folhas regeneradoras do santuário para o confronto final.',
    ingredients: [
      { itemId: 'seiva_luminosa', quantity: 1 },
      { itemId: 'ervas_medicinais', quantity: 1 },
    ],
  },
];

export const IARA_ABILITIES: AbilityDef[] = [
  {
    id: 'iara_cura',
    keyHint: '1',
    name: 'Cura com Ervas',
    shortName: 'Cura',
    description: 'Aplica ervas medicinais para restaurar 38 de Saúde e 12 de Lucidez.',
    cooldownSec: 4,
    costItemId: 'ervas_medicinais',
    costQty: 1,
  },
  {
    id: 'iara_fumaca',
    keyHint: '2',
    name: 'Fumaça Protetora',
    shortName: 'Fumaça',
    description: 'Queima andiroba e jambu criando nuvem densa por 8s que oculta você do Mapinguari.',
    cooldownSec: 16,
    costItems: [
      { itemId: 'andiroba', quantity: 1 },
      { itemId: 'jambu', quantity: 1 },
    ],
  },
  {
    id: 'iara_barreira',
    keyHint: '3',
    name: 'Barreira Mística',
    shortName: 'Barreira',
    description: 'Ergue um círculo espiritual por 6s que repele e atordoa o Mapinguari ao contato.',
    cooldownSec: 22,
    costItems: [
      { itemId: 'copaiba', quantity: 1 },
      { itemId: 'latex_bruto', quantity: 1 },
    ],
    sanityCost: 10,
  },
  {
    id: 'iara_visao',
    keyHint: '4',
    name: 'Visão de Rastros',
    shortName: 'Visão',
    description: 'Sintoniza o Encante por 9s, revelando a distância exata da criatura e rastros ocultos.',
    cooldownSec: 14,
    sanityCost: 6,
  },
];

export const TAINA_ABILITIES: AbilityDef[] = [
  {
    id: 'taina_mirar',
    keyHint: 'Botão Dir. / V',
    name: 'Mirar Arco',
    shortName: 'Mirar',
    description: 'Tensiona o arco de paxiúba para disparo preciso contra alvos e distrações.',
    cooldownSec: 0,
  },
  {
    id: 'taina_atirar',
    keyHint: 'Clique / F',
    name: 'Disparar Flecha',
    shortName: 'Atirar',
    description: 'Dispara uma flecha de taquara. Acerte colmeias, potes de resina ou tigelinhas.',
    cooldownSec: 0.7,
    costItemId: 'flecha_taquara',
    costQty: 1,
  },
  {
    id: 'taina_esquiva',
    keyHint: 'C',
    name: 'Esquiva Rápida',
    shortName: 'Esquiva',
    description: 'Salto ágil lateral que evita golpes do Mapinguari por um instante.',
    cooldownSec: 2.5,
  },
  {
    id: 'taina_defesa',
    keyHint: 'B',
    name: 'Postura de Defesa',
    shortName: 'Defender',
    description: 'Ergue o arco para aparar investidas, reduzindo o dano sofrido em 70%.',
    cooldownSec: 1.5,
  },
];

export function createInitialInventory(characterId: CharacterId): InventorySlot[] {
  if (characterId === 'iara') {
    return [
      { itemId: 'cajado_encante', quantity: 1 },
      { itemId: 'ervas_medicinais', quantity: 3 },
      { itemId: 'andiroba', quantity: 2 },
      { itemId: 'copaiba', quantity: 2 },
      { itemId: 'jambu', quantity: 2 },
      { itemId: 'oleo_querosene', quantity: 1 },
      { itemId: 'latex_bruto', quantity: 1 },
    ];
  }
  return [
    { itemId: 'arco_paxiuba', quantity: 1 },
    { itemId: 'faca_seringueiro', quantity: 1 },
    { itemId: 'flecha_taquara', quantity: 8 },
    { itemId: 'ervas_medicinais', quantity: 2 },
    { itemId: 'jambu', quantity: 1 },
    { itemId: 'cipo_madeira', quantity: 2 },
    { itemId: 'oleo_querosene', quantity: 1 },
  ];
}

export function createInitialStats(characterId: CharacterId): SurvivalStats {
  const char = CHARACTERS[characterId];
  return {
    health: char.baseStats.maxHealth,
    maxHealth: char.baseStats.maxHealth,
    stamina: char.baseStats.maxStamina,
    maxStamina: char.baseStats.maxStamina,
    hydration: char.baseStats.maxHydration,
    maxHydration: char.baseStats.maxHydration,
    sanity: char.baseStats.maxSanity,
    maxSanity: char.baseStats.maxSanity,
    nourishment: 100,
    maxNourishment: 100,
    lanternOil: 88,
    lanternOn: true,
    cluesFound: 0,
    totalClues: 3,
    elapsedSeconds: 0,
  };
}

export const NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'ciclo_borracha',
    chapterLabel: 'Prólogo · Ano de 1894',
    title: 'A Febre do Ouro Branco',
    paragraphs: [
      'No coração da Amazônia, o Ciclo da Borracha rasga estradas de lama entre seringueiras centenárias. Sob o jugo de dívidas impagáveis, trabalhadores avançam cada vez mais fundo na mata fechada em busca do látex que enriquece palácios distantes.',
      'Mas a floresta não esquece as feridas abertas em sua casca. Nas últimas chuvas, três colocações inteiras do Seringal Esperança emudeceram antes do amanhecer.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Acampamento de seringueiro sob chuva e névoa na floresta amazônica do século XIX',
  },
  {
    id: 'sombra_mapinguari',
    chapterLabel: 'O Aviso da Mata',
    title: 'O Despertar do Mapinguari',
    paragraphs: [
      'Troncos grossos foram partidos ao meio como gravetos secos. Um odor acre de almíscar e terra revirada paira sobre o igarapé turvo, acompanhado por pegadas profundas demais para qualquer fera conhecida.',
      'Os antigos chamam-no de Mapinguari: guardião implacável que cobra em carne e terror o preço da ganância sobre o Encante.',
    ],
    imageUrl: GAME_ASSETS.threatMapinguari,
    imageAlt: 'Silhueta sombria do Mapinguari entre samambaias gigantes na neblina amazônica',
  },
  {
    id: 'jornada_comeca',
    chapterLabel: 'Capítulo I · Clareira do Seringal Velho',
    title: 'Entre Sobreviver e Resistir',
    paragraphs: [
      'A chuva cai fria sobre a copa das samaúmas enquanto a noite se aproxima. O som dos pássaros começa a falhar além das árvores grandes.',
      'Recolha recursos medicinais, prepare suas defesas e observe os sinais na neblina: algo colossal já fareja esta clareira.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Clareira amazônica ao anoitecer com cabana de tapiri iluminada por lamparina',
  },
];

export const WORLD_POINTS: WorldPoint[] = [
  {
    id: 'tapiri_abrigo',
    name: 'Tapiri Abandonado',
    category: 'shelter',
    actionLabel: 'Descansar junto ao fogo',
    description:
      'As brasas ainda aquecem o chão de barro batido. Você seca as vestes e recupera parte da calma e do óleo.',
    position: [-5.5, -4.5],
    radius: 3.4,
    repeatable: true,
  },
  {
    id: 'seringueira_norte',
    name: 'Seringueira Sangrada',
    category: 'resource',
    actionLabel: 'Recolher látex e óleo de copaíba',
    description:
      'Cortes frescos vertem látex espesso na tigelinha de folha-de-flandres, próximo a uma árvore de copaíba.',
    position: [8.5, -7.2],
    radius: 3.0,
    repeatable: false,
    rewards: [
      { itemId: 'latex_bruto', quantity: 2 },
      { itemId: 'copaiba', quantity: 1 },
    ],
  },
  {
    id: 'ervas_copaiba',
    name: 'Canteiro de Jambu e Andiroba',
    category: 'resource',
    actionLabel: 'Colher plantas medicinais',
    description:
      'Folhas de jambu, sementes de andiroba e ramos aromáticos preservam a saúde e alimentam rituais.',
    position: [-12.0, 5.8],
    radius: 2.9,
    repeatable: false,
    rewards: [
      { itemId: 'ervas_medicinais', quantity: 2 },
      { itemId: 'jambu', quantity: 2 },
      { itemId: 'andiroba', quantity: 1 },
    ],
  },
  {
    id: 'feixe_flechas_aljava',
    name: 'Aljava de Caçador Caída',
    category: 'resource',
    actionLabel: 'Coletar flechas e cipó',
    description:
      'Um feixe de flechas de taquara preso entre raízes de samaúma, junto a fibras de cipó e óleo.',
    position: [6.2, 8.2],
    radius: 2.8,
    repeatable: false,
    rewards: [
      { itemId: 'flecha_taquara', quantity: 5 },
      { itemId: 'cipo_madeira', quantity: 2 },
      { itemId: 'oleo_querosene', quantity: 1 },
    ],
  },
  {
    id: 'caderno_capataz',
    name: 'Caixa de Suprimentos do Seringal',
    category: 'mission',
    actionLabel: 'Examinar caderno e suprimentos',
    description:
      'Um caderno encharcado relata os primeiros ataques noturnos, junto a um frasco de querosene e copaíba.',
    position: [-8.2, -10.8],
    radius: 2.9,
    repeatable: false,
    rewards: [
      { itemId: 'diario_seringal', quantity: 1 },
      { itemId: 'oleo_querosene', quantity: 1 },
      { itemId: 'copaiba', quantity: 1 },
    ],
  },
  {
    id: 'igarape_margem',
    name: 'Margem do Igarapé',
    category: 'water',
    actionLabel: 'Beber água corrente',
    description:
      'A água fresca do igarapé acalma a sede e limpa a lama dos braços. A correnteza traz folhas arrancadas rio acima.',
    position: [13.5, 6.2],
    radius: 3.6,
    repeatable: true,
  },
  {
    id: 'rastro_mapinguari',
    name: 'Rastro do Mapinguari',
    category: 'clue',
    actionLabel: 'Examinar pegada na lama',
    description:
      'Uma pegada colossal afundada na argila úmida. O ar fica pesado e silencioso ao redor.',
    position: [2.8, -14.8],
    radius: 3.4,
    repeatable: false,
  },
  {
    id: 'arvore_estilhacada',
    name: 'Tronco Partido ao Meio',
    category: 'clue',
    actionLabel: 'Inspecionar marcas de garras',
    description:
      'Marcas profundas sulcam o cerne da madeira dura. O cheiro de almíscar indica passagem recente.',
    position: [-14.2, -11.5],
    radius: 3.2,
    repeatable: false,
    rewards: [{ itemId: 'cipo_madeira', quantity: 2 }],
  },
  {
    id: 'marco_encante',
    name: 'Marco Ancestral do Encante',
    category: 'shrine',
    actionLabel: 'Recolher Pedra do Encante',
    description:
      'Pedras antigas cobertas de musgo irradiam lucidez e concedem um talismã protetor da mata.',
    position: [14.5, -12.5],
    radius: 3.4,
    repeatable: false,
    rewards: [
      { itemId: 'amuleto_encante', quantity: 1 },
      { itemId: 'andiroba', quantity: 1 },
    ],
  },
  {
    id: 'canoa_igarape',
    name: 'Canoa do Cais do Igarapé',
    category: 'canoe',
    actionLabel: 'Preparar e partir na fuga de canoa',
    description:
      'Uma canoa escondida entre os aguapés junto ao cais. Requer recursos de vedação (Cipó/Látex ou Madeira de Calafeto) e as pistas do seringal para iniciar a Última Travessia.',
    position: [14.2, 7.6],
    radius: 3.3,
    repeatable: true,
  },
  {
    id: 'passagem_rio_almas',
    name: 'Passagem · Trilha do Rio das Almas',
    category: 'passage',
    actionLabel: 'Atravessar para a Fase 2 (Rio das Almas)',
    description:
      'Picada alagada com cais de madeira e lanterna ribeirinha que leva do Seringal Velho até São Miguel das Águas.',
    position: [15.6, 9.6],
    radius: 3.6,
    repeatable: true,
    passageTo: 2,
  },
];

export const CHAPTER1_MISSIONS: GenericMissionDef[] = [
  {
    id: 'c1_m1_vestigios_floresta',
    number: 1,
    title: 'Missão 1 · Vestígios na Floresta',
    summary:
      'Investigue a clareira do seringal, recolha o caderno do capataz e descubra o que aconteceu com os trabalhadores.',
    objectives: [
      { id: 'c1_investigate_camp', label: 'Recolher o Caderno do Capataz e suprimentos' },
      { id: 'c1_inspect_rubber', label: 'Inspecionar a Seringueira Sangrada e vestígios' },
    ],
  },
  {
    id: 'c1_m2_rugido_mata',
    number: 2,
    title: 'Missão 2 · O Rugido na Mata',
    summary:
      'Investigue os sons misteriosos, encontre rastros do Mapinguari e sobreviva ao encontro com a criatura.',
    objectives: [
      { id: 'c1_find_tracks', label: 'Encontrar a pegada do Mapinguari e o tronco partido' },
      { id: 'c1_survive_mapinguari', label: 'Sobreviver ao cerco do Mapinguari e chegar ao Marco Ancestral' },
    ],
  },
  {
    id: 'c1_m3_ultima_travessia',
    number: 3,
    title: 'Missão 3 · A Última Travessia',
    summary:
      'Encontre a canoa no Cais do Igarapé, prepare recursos de vedação e fuja pelas águas rumo ao Rio das Almas.',
    objectives: [
      { id: 'c1_prepare_canoe', label: 'Encontrar a canoa e preparar recursos de travessia' },
      { id: 'c1_escape_creek', label: 'Fugir de canoa pelo Cais do Igarapé até o Rio das Almas' },
    ],
  },
];

export const CHAPTER1_SIDE_OBJECTIVES: MissionObjective[] = [
  {
    id: 'c1_side_plantas',
    label: 'Secundária: Colher ervas, jambu e andiroba no canteiro oeste',
  },
  {
    id: 'c1_side_aljava',
    label: 'Secundária: Recuperar flechas de taquara e cipó na Aljava Caída',
  },
];

export const CHAPTER1_DIALOGUES: Record<string, DialogueNode> = {
  c1_iara_taina_inicio: {
    id: 'c1_iara_taina_inicio',
    speakerName: 'Iara & Tainá',
    speakerRole: 'Diálogo junto ao Tapiri',
    speakerAccent: '#c89b4b',
    paragraphs: [
      'Iara examina as cinzas frias do tapiri enquanto Tainá observa as marcas de facão abandonadas às pressas nas seringueiras.',
      '“Ninguém fugiu por vontade própria,” diz Tainá. “O capataz deixou o caderno para trás, e algo grande está quebrando a mata ao norte. Precisamos descobrir o que aconteceu antes de descermos pelo igarapé.”',
    ],
    choices: [
      {
        id: 'c1_banter_ok',
        label: 'Vamos investigar o caderno, os rastros e preparar uma rota de fuga.',
        nextNodeId: null,
      },
    ],
  },
};

export function createInitialChapter1Progress(): Chapter1Progress {
  return {
    activeMissionId: 'c1_m1_vestigios_floresta',
    completedObjectives: [],
    sideObjectives: [],
    canoePrepared: false,
    escapeCompleted: false,
    chapter1Completed: false,
  };
}

export function createInitialCampaignContinuity(): CampaignContinuity {
  return {
    unlockedChapters: [1],
    rescuedCharacters: [],
    completedSideMissions: [],
    decisions: [],
    evolutionLevel: 1,
    attributeBonuses: {
      vigor: 0,
      botany: 0,
      agility: 0,
      spirit: 0,
    },
    escapeDifficulty: 'normal',
    unlockedEndings: [],
  };
}

export const ESCAPE_SEQUENCES: Record<
  'escape_ch1' | 'escape_ch2' | 'escape_ch4' | 'escape_ch5',
  EscapeSequenceConfig
> = {
  escape_ch1: {
    id: 'escape_ch1',
    fromChapter: 1,
    toChapter: 2,
    vesselType: 'canoa',
    vesselName: 'Canoa do Igarapé',
    title: 'A Última Travessia · Fuga do Seringal Velho',
    subtitle:
      'O Mapinguari avança pela margem! Conduza a canoa entre troncos caídos e correntezas até o Rio das Almas.',
    passengerNames: ['Iara', 'Tainá'],
    distanceGoal: 420,
    threatKind: 'mapinguari_margem',
  },
  escape_ch2: {
    id: 'escape_ch2',
    fromChapter: 2,
    toChapter: 3,
    vesselType: 'barco_madeira',
    vesselName: 'Barco de Madeira de São Miguel',
    title: 'A Fuga pelo Rio · Rumo ao Coração da Mata',
    subtitle:
      'Com os trabalhadores resgatados a bordo, desvie de redemoinhos, troncos e perseguidores enquanto a Cobra Grande agita o canal!',
    passengerNames: ['Iara', 'Tainá', 'Trabalhadores Resgatados'],
    distanceGoal: 540,
    threatKind: 'cobra_e_capatazes',
  },
  escape_ch4: {
    id: 'escape_ch4',
    fromChapter: 4,
    toChapter: 5,
    vesselType: 'barco_transporte',
    vesselName: 'Barco de Transporte da Resistência',
    title: 'Fuga do Porto · Rumo à Terra dos Encantados',
    subtitle:
      'O alarme da Cidade da Borracha soou! Navegue em alta velocidade por redemoinhos, barricas flutuantes e perseguição armada até a Terra dos Encantados.',
    passengerNames: ['Iara', 'Tainá', 'Bento', 'Trabalhadores da Resistência'],
    distanceGoal: 660,
    threatKind: 'guardas_porto',
  },
  escape_ch5: {
    id: 'escape_ch5',
    fromChapter: 5,
    toChapter: 6,
    vesselType: 'barco_madeira',
    vesselName: 'Embarcação do Rio Subterrâneo',
    title: 'Fuga pelo Rio Subterrâneo · Retorno à Luz da Mata',
    subtitle:
      'As águas subterrâneas transbordam! Desvie de rochas submersas, correntezas e espíritos das águas até a saída da caverna!',
    passengerNames: ['Iara', 'Tainá', 'Maíra', 'Aruã'],
    distanceGoal: 620,
    threatKind: 'espiritos_e_rochas',
  },
};

export const ENVIRONMENTAL_TARGETS: EnvironmentalTarget[] = [
  {
    id: 'colmeia_norte',
    name: 'Colmeia de Marimbondos',
    kind: 'hive',
    position: [-1.5, 3.2, -13.2],
    radius: 0.9,
    effectRadius: 7.5,
  },
  {
    id: 'pote_resina_leste',
    name: 'Pote de Resina Inflamável',
    kind: 'resin_pot',
    position: [9.5, 2.6, -12.8],
    radius: 0.85,
    effectRadius: 8.0,
  },
  {
    id: 'tigelinha_distracao',
    name: 'Tigelinha Metálica de Látex',
    kind: 'tin_cup',
    position: [9.3, 1.4, -7.2],
    radius: 0.7,
    effectRadius: 18.0,
  },
];

export const LOADING_TIPS: string[] = [
  'As flechas de Tainá não matam o Mapinguari diretamente: acerte colmeias, potes de resina ou tigelinhas metálicas para atordoá-lo ou distraí-lo.',
  'Iara pode queimar andiroba e jambu para criar Fumaça Protetora, ocultando seu rastro mesmo sob perseguição.',
  'Apagar a lamparina (tecla L) reduz a distância em que o Mapinguari consegue avistar você pela neblina.',
  'Correr gera ruído alto que atrai a criatura. Caminhe devagar ou use obstáculos como troncos para quebrar a linha de visão.',
  'Use o inventário (tecla I) para fabricar flechas, cataplasmas medicinais ou Kits de Calafeto para reparar embarcações durante as fugas.',
];

import {
  Chapter3MissionId,
  Chapter3Progress,
  ChapterId,
  DialogueNode,
  GenericMissionDef,
  MissionObjective,
  NarrativeBeat,
  WorldPoint,
} from '../types/game';
import { GAME_ASSETS } from './gameData';

export const CHAPTER3_LOCATION_NAME = 'Santuário Primordial · O Coração da Mata';

export interface StageOverview {
  chapter: ChapterId;
  badge: string;
  title: string;
  subtitle: string;
  location: string;
  threat: string;
  description: string;
  passageHint: string;
  unlockRequirement: string;
}

export const CAMPAIGN_STAGES: StageOverview[] = [
  {
    chapter: 1,
    badge: 'Fase 1 · Capítulo I',
    title: 'Seringal Velho',
    subtitle: 'Vestígios e A Última Travessia',
    location: 'Seringal Esperança (1894)',
    threat: 'Mapinguari na Neblina',
    description:
      'Investigue os desaparecimentos no seringal, sobreviva ao rugido do Mapinguari, prepare a canoa com recursos da mata e fuja pelo Cais do Igarapé.',
    passageHint: 'Cais do Igarapé (X: 16, Z: 10) · Fuga de Canoa para Fase 2',
    unlockRequirement: 'Região inicial da campanha.',
  },
  {
    chapter: 2,
    badge: 'Fase 2 · Capítulo II',
    title: 'Rio das Almas',
    subtitle: 'São Miguel das Águas e O Cativeiro',
    location: 'Vila Ribeirinha e Igarapé',
    threat: 'Cobra Grande e Capatazes de Firmino',
    description:
      'Converse com Anselmo e Maíra, decifre símbolos submersos, liberte os trabalhadores do cativeiro de Firmino e embarque na fuga de barco pelo rio.',
    passageHint: 'Portal Leste (X: 25, Z: 16) · Retorno Oeste (X: -20, Z: -2)',
    unlockRequirement: 'Conclua as missões principais de Seringal Velho e a fuga de canoa.',
  },
  {
    chapter: 3,
    badge: 'Fase 3 · Capítulo III',
    title: 'O Coração da Mata',
    subtitle: 'Santuário da Sumaúma-Mãe',
    location: 'Mata Profunda e Raízes Sagradas',
    threat: 'Mapinguari Guardião e Capatazes da Borracha',
    description:
      'Siga a trilha ancestral, encontre os registros de Maíra, harmonizem os 3 Selos do Encante, desarme as cargas de Firmino e abra a passagem oculta para a Cidade da Borracha.',
    passageHint: 'Passagem Oculta Leste (X: 20, Z: 12) · Retorno Oeste (X: -19, Z: 0)',
    unlockRequirement: 'Liberte os cativos e conclua a Fuga pelo Rio das Almas.',
  },
  {
    chapter: 4,
    badge: 'Fase 4 · Capítulo IV',
    title: 'A Cidade da Borracha',
    subtitle: 'Porto de Vila Esperança',
    location: 'Entreposto Fluvial e Armazéns (1894)',
    threat: 'Guardas Armados, Capatazes e Coronel Firmino',
    description:
      'Investigue o porto e a cidade, infiltre-se no armazém para recuperar os planos de Firmino contra o Coração do Encante, organize a resistência dos trabalhadores e fuja de embarcação rumo à Terra dos Encantados.',
    passageHint: 'Porto Fluvial · Barco de Transporte (X: 22, Z: 14) · Retorno Oeste (X: -22, Z: 0)',
    unlockRequirement: 'Descubra a rota de Firmino no Coração da Mata e abra a Passagem Oculta.',
  },
  {
    chapter: 5,
    badge: 'Fase 5 · Capítulo V',
    title: 'A Terra dos Encantados',
    subtitle: 'Cavernas, Rio Subterrâneo e Guardiões',
    location: 'Mata Antiga, Cavernas e Águas Luminosas',
    threat: 'Guardiões das Pedras, Sombras, Espíritos e Guardião Antigo',
    description:
      'Conheça Aruã e reencontre Maíra, navegue de barco pelo rio subterrâneo, decifre as três Pedras da Memória, compreenda o Guardião Antigo, escape pelas corredeiras subterrâneas e desbloqueie a rota para O Último Encante.',
    passageHint: 'Limiar Leste · Último Encante (X: 24, Z: 4) · Retorno Oeste (X: -25, Z: 13)',
    unlockRequirement: 'Recupere os planos no Armazém e conclua a Fuga do Porto na Cidade da Borracha.',
  },
  {
    chapter: 6,
    badge: 'Fase 6 · Capítulo VI (Final)',
    title: 'O Último Encante',
    subtitle: 'O Coração do Encante e o Confronto Final',
    location: 'Santuário Ancestral, Grutas e Lagoa Sagrada',
    threat: 'Exército de Coronel Firmino, Mapinguari e Cobra Grande',
    description:
      'Reúna Anselmo, Maíra, Aruã e os sobreviventes resgatados, restaure os três Sítios de Proteção, detenha a invasão armada de Coronel Firmino, testemunhe o despertar conjunto dos guardiões e decida o destino da Amazônia.',
    passageHint: 'Retorno Oeste · Terra dos Encantados (X: -28, Z: 2) · Coração (X: 0, Z: 0)',
    unlockRequirement: 'Desvende as 3 Pedras da Memória, dialogue com o Guardião Antigo, recolha os Registros e conclua a Fuga Subterrânea.',
  },
];

export const CHAPTER3_NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'ch3_trilha_raiz',
    chapterLabel: 'Capítulo III · O Coração da Mata',
    title: 'A Trilha Ancestral',
    paragraphs: [
      'Após escapar pelo Rio das Almas, Iara e Tainá atravessam o arco de pedra que guarda a mata mais antiga da Amazônia — onde raízes colossais formam pontes sobre fendas de neblina luminosa.',
      'No centro do santuário ergue-se a Sumaúma-Mãe, onde os antigos registraram a ligação sagrada entre o Mapinguari da terra firme e a Cobra Grande das águas.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Santuário primordial da Sumaúma-Mãe sob neblina amazônica',
  },
  {
    id: 'ch3_convergencia',
    chapterLabel: 'Os Homens da Borracha',
    title: 'Rastros de Pólvora e Um Novo Destino',
    paragraphs: [
      'Mesmo aqui, capatazes de Coronel Firmino abriram picadas clandestinas para cercar as raízes da árvore-mãe com pólvora e mapear o caminho até uma base maior rio abaixo: a Cidade da Borracha.',
      'Encontre as anotações de Maíra, desperte os três Selos do Encante, desative as cargas explosivas e descubra a passagem oculta para deter os planos do coronel.',
    ],
    imageUrl: GAME_ASSETS.threatMapinguari,
    imageAlt: 'Guardiões ancestrais diante do Coração da Mata',
  },
];

export const CHAPTER3_LOADING_TIPS: string[] = [
  'Encontre as marcas seguras da Trilha Ancestral e o acampamento avançado de Maíra (-4, -8) para compreender o elo entre Mapinguari e Cobra Grande.',
  'Harmonize os 3 Selos do Encante (Norte, Sul e Leste) para acalmar a fúria do Mapinguari no santuário.',
  'Inspecione a trilha dos capatazes (14, 8) e desarme os 2 detonadores de pólvora para descobrir o próximo destino de Firmino: a Cidade da Borracha.',
  'Você pode voltar ao Rio das Almas (Fase 2) pela Passagem Oeste em X: -19, Z: 0.',
];

export interface Chapter3MissionDef extends GenericMissionDef {
  id: Chapter3MissionId;
}

export const CHAPTER3_MISSIONS: Chapter3MissionDef[] = [
  {
    id: 'c3_m0_trilha_ancestral',
    number: 1,
    title: 'Missão 1 · A Trilha Ancestral',
    summary:
      'Explore a floresta profunda, encontre sinais antigos e identifique o caminho seguro entre as fendas luminosas.',
    objectives: [
      { id: 'c3_sinais_trilha', label: 'Investigar os sinais ancestrais na clareira oeste' },
      { id: 'c3_espelho_agua', label: 'Identificar o caminho seguro junto ao Espelho d’Água' },
    ],
  },
  {
    id: 'c3_m1_selos_encante',
    number: 2,
    title: 'Missão 2 · A Memória da Mata',
    summary:
      'Encontre Maíra no santuário, investigue os símbolos e desperte os 3 Selos para compreender a ligação entre Mapinguari e Cobra Grande.',
    objectives: [
      { id: 'c3_maira_memoria', label: 'Conversar com Maíra sobre o elo entre Mapinguari e Cobra Grande' },
      { id: 'c3_selo_norte', label: 'Harmonizar o Selo Norte (Raiz da Chuva)' },
      { id: 'c3_selo_sul', label: 'Harmonizar o Selo Sul (Seiva Antiga)' },
      { id: 'c3_selo_leste', label: 'Harmonizar o Selo Leste (Vento das Copas)' },
    ],
  },
  {
    id: 'c3_m2_sabotagem_raiz',
    number: 3,
    title: 'Missão 3 · Os Homens da Borracha',
    summary:
      'Investigue a rota dos capatazes, desarme as cargas de pólvora nas raízes e descubra os planos de Firmino rumo à Cidade da Borracha.',
    objectives: [
      { id: 'c3_rota_capatazes', label: 'Investigar a rota e despachos dos capatazes de Firmino' },
      { id: 'c3_carga_1', label: 'Desarmar Carga de Pólvora Oeste' },
      { id: 'c3_carga_2', label: 'Desarmar Carga de Pólvora Leste' },
    ],
  },
  {
    id: 'c3_m3_coracao_mata',
    number: 4,
    title: 'Missão 4 · A Passagem Oculta',
    summary:
      'Sele o Coração do Encante na Sumaúma-Mãe (X: 0, Z: 0) e alcance a Passagem Oculta para a Cidade da Borracha (X: 20, Z: 12).',
    objectives: [
      { id: 'c3_ritual_final', label: 'Selar o Coração do Encante na Sumaúma-Mãe' },
      { id: 'c3_passagem_cidade_encontrada', label: 'Desbloquear a Passagem Oculta para a Cidade da Borracha' },
    ],
  },
];

export const CHAPTER3_SIDE_OBJECTIVES: MissionObjective[] = [
  {
    id: 'c3_side_jardim_sagrado',
    label: 'Secundária: Recolher ervas e madeira de calafeto no Jardim Sagrado',
  },
  {
    id: 'c3_side_dialogo_iara_taina',
    label: 'Secundária: Compartilhar a visão do Encante entre Iara e Tainá junto ao Braseiro',
  },
];

export const CHAPTER3_WORLD_POINTS: WorldPoint[] = [
  {
    id: 'passagem_volta_rio',
    name: 'Passagem · Retorno ao Rio das Almas',
    category: 'passage',
    actionLabel: 'Voltar para a Fase 2 (Rio das Almas)',
    description:
      'Arco de raízes antigas com lanterna que conduz de volta ao acampamento e ao Rio das Almas.',
    position: [-19.5, 0],
    radius: 3.5,
    repeatable: true,
    passageTo: 2,
  },
  {
    id: 'c3_sinais_trilha',
    name: 'Marco da Trilha Ancestral',
    category: 'clue',
    actionLabel: 'Examinar sinais gravados na raiz',
    description:
      'Símbolos entalhados indicam as trilhas seguras sobre a névoa e apontam para os três Selos do Encante.',
    position: [-14.0, 4.2],
    radius: 3.3,
    repeatable: false,
    rewards: [{ itemId: 'cipo_madeira', quantity: 2 }],
  },
  {
    id: 'fogueira_santuario',
    name: 'Braseiro dos Antigos',
    category: 'shelter',
    actionLabel: 'Descansar e conversar com sua aliada',
    description: 'Fogo ritual protegido sob raízes arqueadas. Restaura Saúde, Lucidez e Óleo.',
    position: [-12.5, -6.5],
    radius: 3.2,
    repeatable: true,
  },
  {
    id: 'nascente_espelho',
    name: 'Espelho d’Água da Cobra Grande',
    category: 'water',
    actionLabel: 'Beber da fonte e observar os reflexos',
    description: 'Água cristalina que revela a passagem segura pela mata profunda. Restaura Água e Fôlego.',
    position: [-8.5, 11.5],
    radius: 3.4,
    repeatable: true,
  },
  {
    id: 'c3_maira_santuario',
    name: 'Maíra · Registros da Mata',
    category: 'npc',
    actionLabel: 'Conversar com Maíra',
    description: 'Maíra seguiu as correntezas ancestrais e decifra a ligação entre os guardiões e o desequilíbrio.',
    position: [-4.8, -8.8],
    radius: 3.4,
    repeatable: true,
  },
  {
    id: 'c3_ervas_sagradas',
    name: 'Jardim de Jambu, Copaíba e Calafeto',
    category: 'resource',
    actionLabel: 'Colher ervas, flechas e tábuas de calafeto',
    description: 'Suprimentos botânicos, flechas e resinas úteis para curar feridas e reparar embarcações.',
    position: [11.5, -12.0],
    radius: 3.1,
    repeatable: false,
    rewards: [
      { itemId: 'ervas_medicinais', quantity: 3 },
      { itemId: 'copaiba', quantity: 2 },
      { itemId: 'flecha_taquara', quantity: 6 },
      { itemId: 'madeira_calafeto', quantity: 2 },
    ],
  },
  {
    id: 'c3_selo_norte',
    name: 'Selo do Encante · Norte',
    category: 'shrine',
    actionLabel: 'Harmonizar Selo Norte',
    description: 'Monólito gravado com espirais da chuva. Reacende a proteção ancestral da copa norte.',
    position: [0, -15.5],
    radius: 3.5,
    repeatable: false,
    rewards: [{ itemId: 'semente_sumauma', quantity: 1 }],
  },
  {
    id: 'c3_selo_sul',
    name: 'Selo do Encante · Sul',
    category: 'shrine',
    actionLabel: 'Harmonizar Selo Sul',
    description: 'Pilar de pedra viva junto às raízes sul. Desperta o pulso dourado do santuário.',
    position: [2.5, 15.8],
    radius: 3.5,
    repeatable: false,
    rewards: [{ itemId: 'semente_sumauma', quantity: 1 }],
  },
  {
    id: 'c3_selo_leste',
    name: 'Selo do Encante · Leste',
    category: 'shrine',
    actionLabel: 'Harmonizar Selo Leste',
    description: 'Obelisco coberto de musgo luminoso que sintoniza os ventos da floresta.',
    position: [16.5, -1.5],
    radius: 3.5,
    repeatable: false,
    rewards: [{ itemId: 'semente_sumauma', quantity: 1 }],
  },
  {
    id: 'c3_rota_capatazes',
    name: 'Acampamento da Rota dos Capatazes',
    category: 'clue',
    actionLabel: 'Inspecionar despachos e mapas de Firmino',
    description:
      'Caixotes de borracha e ordens assinadas por Coronel Firmino revelando seu próximo alvo: reunir barcaças na Cidade da Borracha para invadir o Coração do Encante.',
    position: [13.8, 8.2],
    radius: 3.5,
    repeatable: false,
    rewards: [
      { itemId: 'oleo_querosene', quantity: 1 },
      { itemId: 'corda', quantity: 1 },
    ],
  },
  {
    id: 'c3_carga_1',
    name: 'Explosivo de Firmino · Raiz Oeste',
    category: 'mission',
    actionLabel: 'Desarmar carga de pólvora',
    description: 'Barris de pólvora e pavio instalados contra uma raiz mestra da Sumaúma-Mãe.',
    position: [-6.8, 4.2],
    radius: 3.3,
    repeatable: false,
    rewards: [{ itemId: 'peixe_seco', quantity: 1 }],
  },
  {
    id: 'c3_carga_2',
    name: 'Explosivo de Firmino · Raiz Leste',
    category: 'mission',
    actionLabel: 'Desarmar carga de pólvora',
    description: 'Caixas de dinamite conectadas ao tronco central da Sumaúma-Mãe.',
    position: [7.5, 5.0],
    radius: 3.3,
    repeatable: false,
    rewards: [{ itemId: 'jambu', quantity: 2 }],
  },
  {
    id: 'c3_altar_coracao',
    name: 'Altar do Coração do Encante',
    category: 'shrine',
    actionLabel: 'Sintonizar o Coração do Encante',
    description:
      'O núcleo vivo da Amazônia sob a Sumaúma-Mãe. Ao selá-lo, revela a passagem oculta para deter Coronel Firmino na Cidade da Borracha.',
    position: [0, 0],
    radius: 4.0,
    repeatable: true,
  },
  {
    id: 'passagem_cidade_borracha',
    name: 'Passagem Oculta · A Cidade da Borracha',
    category: 'passage',
    actionLabel: 'Avançar para a Fase 4 (A Cidade da Borracha)',
    description:
      'Desfiladeiro encoberto por cipós além da trilha dos capatazes que desce até o porto fluvial da Cidade da Borracha.',
    position: [20.0, 12.0],
    radius: 3.8,
    repeatable: true,
    passageTo: 4,
  },
];

export function createInitialChapter3Progress(): Chapter3Progress {
  return {
    activeMissionId: 'c3_m0_trilha_ancestral',
    completedObjectives: [],
    sideObjectives: [],
    sealsHarmonized: 0,
    chargesDisarmed: 0,
    mairaCluesFound: false,
    firminoCityIntelFound: false,
    guardianPacified: false,
    passageUnlocked: false,
    chapter3Completed: false,
  };
}

export const CHAPTER3_DIALOGUES: Record<string, DialogueNode> = {
  maira_santuario_lore: {
    id: 'maira_santuario_lore',
    speakerName: 'Maíra',
    speakerRole: 'Guardiã da Memória',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Tainá, Iara... vejam as raízes da Sumaúma-Mãe. O Mapinguari não atacava sem razão no Seringal Velho, nem a Cobra Grande agitava as águas por capricho. Terra e água formam o mesmo corpo vivo.”',
      '“Quando os homens de Firmino abriram picadas aqui com pólvora, feriram as duas metades do Encante. Despertem os três Selos e desarmem as cargas — e depois sigam os rastros dos capatazes até o próximo entreposto deles.”',
    ],
    choices: [
      {
        id: 'maira_ch3_ask_origin',
        label: 'Tainá: “De onde vem essa ligação tão antiga entre as duas criaturas?”',
        nextNodeId: 'maira_ch3_origin_reply',
        effectTag: 'c3_maira_talked',
      },
      {
        id: 'maira_ch3_done',
        label: 'Vamos restaurar os selos e investigar a rota de Firmino.',
        nextNodeId: null,
        effectTag: 'c3_maira_talked',
      },
    ],
  },
  maira_ch3_origin_reply: {
    id: 'maira_ch3_origin_reply',
    speakerName: 'Maíra',
    speakerRole: 'Guardiã da Memória',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Quando o mundo nasceu sob a copa da primeira samaúma, um espírito ficou de guarda nas raízes e troncos — o Mapinguari — e o outro nas veias de água corrente — a Cobra Grande. Nenhum deles odeia quem entra na mata com respeito.”',
      '“Mas Firmino quer arrancar o próprio Coração do Encante. Descobram para onde ele levou os mapas da expedição.”',
    ],
    choices: [
      {
        id: 'maira_ch3_close',
        label: 'Não permitiremos que ele alcance o Coração do Encante.',
        nextNodeId: null,
      },
    ],
  },
  iara_taina_braseiro: {
    id: 'iara_taina_braseiro',
    speakerName: 'Iara & Tainá',
    speakerRole: 'Diálogo junto ao Braseiro dos Antigos',
    speakerAccent: '#c89b4b',
    paragraphs: [
      'Iara estende as mãos sobre as brasas antigas enquanto Tainá ajusta a corda de seu arco de paxiúba. O silêncio aqui soa diferente do seringal: é um silêncio atento, ancestral.',
      '“Se Firmino pretende usar a Cidade da Borracha como base para abrir estradas até este santuário, nossa luta não termina sob esta árvore,” diz Tainá. Iara assente: “Precisamos cortar o mal pela raiz lá no porto.”',
    ],
    choices: [
      {
        id: 'ch3_banter_done',
        label: 'Seguir juntas pela trilha do santuário.',
        nextNodeId: null,
        effectTag: 'c3_iara_taina_banter',
      },
    ],
  },
};

export const CHAPTER3_HEART_DIALOGUE: DialogueNode = {
  id: 'c3_heart_choice',
  speakerName: 'Coração do Encante',
  speakerRole: 'Santuário da Sumaúma-Mãe',
  speakerAccent: '#62d9b8',
  paragraphs: [
    'A Sumaúma-Mãe vibra com uma luz dourada e esmeralda que percorre todas as raízes do vale. O Mapinguari abaixa a cabeça diante dos pilares restaurados e recua em paz para a mata funda.',
    'Com os papéis dos capatazes revelando que Coronel Firmino está armando uma grande expedição na Cidade da Borracha para invadir o território sagrado conhecido como Coração do Encante, a passagem oculta a leste (X: 20, Z: 12) começa a se abrir.',
  ],
  choices: [
    {
      id: 'c3_restore_harmony',
      label: 'Devolver as Sementes da Sumaúma ao Altar e abrir a Passagem Oculta para a Cidade da Borracha.',
      hint: 'Desbloqueia a Fase 4 (A Cidade da Borracha) e evolui atributos das guardiãs',
      nextNodeId: null,
      effectTag: 'c3_complete_harmony',
    },
    {
      id: 'c3_guardian_oath',
      label: 'Erguer a relíquia como Guardiã do Encante e marchar contra os planos de Firmino.',
      hint: 'Desbloqueia a Fase 4 (A Cidade da Borracha) com bênção protetora',
      nextNodeId: null,
      effectTag: 'c3_complete_guardian',
    },
  ],
};

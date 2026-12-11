import {
  Chapter5MissionId,
  Chapter5Progress,
  DialogueNode,
  GenericMissionDef,
  MissionObjective,
  NarrativeBeat,
  WorldPoint,
} from '../types/game';
import { GAME_ASSETS } from './gameData';

export const CHAPTER5_LOCATION_NAME = 'A Terra dos Encantados · Cavernas e Águas Vivas';

export const CHAPTER5_NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'ch5_chegada_encantados',
    chapterLabel: 'Capítulo V · A Terra dos Encantados',
    title: 'Onde as Águas Brilham Sem Lua',
    paragraphs: [
      'Guiadas pela rota secreta de Bento após a fuga do Porto de Vila Esperança, Iara e Tainá penetram uma fronteira fluvial oculta por cortinas de cipós e neblina fosforescente.',
      'Os documentos apreendidos de Coronel Firmino mencionavam esta região como um território vivo de rios subterrâneos e cavernas antigas — onde o comerciante acreditava poder dominar as forças que protegem a Amazônia.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Águas luminosas e árvores gigantescas na Terra dos Encantados',
  },
  {
    id: 'ch5_rede_encante',
    chapterLabel: 'Os Guardiões e o Desequilíbrio',
    title: 'O Elo Entre Terra e Água',
    paragraphs: [
      'Ao atracar na margem luminosa, árvores colossais se inclinam sem vento e ecos antigos ressoam vindos de galerias subterrâneas. Sombras observam entre os troncos e espíritos deslizam sob as cachoeiras.',
      'Com a ajuda de Maíra e do guardião Aruã, Iara e Tainá precisarão desvendar o rio subterrâneo, ler as três Pedras da Memória e compreender o Guardião Antigo antes que o equilíbrio do Último Encante se rompa por completo.',
    ],
    imageUrl: GAME_ASSETS.threatMapinguari,
    imageAlt: 'Presenças ancestrais guardando o território dos encantados',
  },
];

export const CHAPTER5_LOADING_TIPS: string[] = [
  'Na Terra dos Encantados, Sombras da Floresta se dissipam quando observadas diretamente com a Lamparina acesa (tecla L) ou com a Visão de Rastros de Iara.',
  'Converse com Aruã (-9, 3) e Maíra (-4, 9) para desvendar aos poucos os sinais das cavernas e do desequilíbrio.',
  'Entre pela Passagem Estreita (-8, -5) para alcançar a caverna do Rio Subterrâneo, embarque no pequeno barco (-6, -12) ou siga pela passarela iluminada na galeria leste (16, -13) até a Fuga pelo Rio Subterrâneo (19, -17).',
  'Os Guardiões das Pedras e o Guardião Antigo reagem ao respeito e à observação — você não precisa destruir os seres encantados para abrir caminho.',
  'Após concluir a Fuga pelo Rio Subterrâneo (19, -17), a passagem para O Último Encante (24, 4) é desbloqueada para avançar à Fase 6.',
];

export interface Chapter5MissionDef extends GenericMissionDef {
  id: Chapter5MissionId;
}

export const CHAPTER5_MISSIONS: Chapter5MissionDef[] = [
  {
    id: 'c5_m1_chegada',
    number: 1,
    title: 'Missão 1 · A Chegada ao Território',
    summary:
      'Desembarque da embarcação, explore a margem luminosa, encontre os sinais antigos, identifique uma passagem segura e conheça Aruã.',
    objectives: [
      { id: 'c5_desembarcar_explorar', label: 'Desembarcar e examinar o Atracadouro Luminoso (-22, 12)' },
      { id: 'c5_sinais_antigos', label: 'Encontrar os sinais antigos e a ponte segura de raízes (-15, 7)' },
      { id: 'c5_conhecer_arua', label: 'Conhecer Aruã, guardião da passagem antiga (-9, 3)' },
    ],
  },
  {
    id: 'c5_m2_rio_subterraneo',
    number: 2,
    title: 'Missão 2 · O Rio Subterrâneo',
    summary:
      'Encontre a entrada da caverna pelo desfiladeiro, navegue pelo rio subterrâneo em um pequeno barco e descubra os símbolos antigos.',
    objectives: [
      { id: 'c5_entrar_caverna', label: 'Atravessar a passagem estreita até a Caverna Subterrânea (-8, -5)' },
      { id: 'c5_navegar_barco_sub', label: 'Embarcar e navegar no pequeno barco do Rio Subterrâneo (-6, -12)' },
      { id: 'c5_simbolos_caverna', label: 'Encontrar os símbolos antigos na câmara inundada (7, -17)' },
    ],
  },
  {
    id: 'c5_m3_pedras_memoria',
    number: 3,
    title: 'Missão 3 · As Pedras da Memória',
    summary:
      'Localize os três conjuntos de símbolos, investigue suas inscrições, supere os desafios ambientais e descubra a ligação entre as entidades.',
    objectives: [
      { id: 'c5_pedra_1', label: 'Investigar a 1ª Pedra da Memória · Cachoeira Luminosa (4, 14)' },
      { id: 'c5_pedra_2', label: 'Investigar a 2ª Pedra da Memória · Ruínas Antigas (9, 1)' },
      { id: 'c5_pedra_3', label: 'Investigar a 3ª Pedra da Memória · Planalto Elevado (15, 16)' },
    ],
  },
  {
    id: 'c5_m4_guardiao_antigo',
    number: 4,
    title: 'Missão 4 · O Guardião Antigo',
    summary:
      'Ouça Maíra, alcance a passagem protegida pelo Guardião Antigo, compreenda seu comportamento e resolva o desafio sem destruição.',
    objectives: [
      { id: 'c5_conversar_maira_ch5', label: 'Conversar com Maíra sobre a rede do Encante (-4, 9)' },
      { id: 'c5_encontrar_guardiao', label: 'Alcançar o limiar protegido pelo Guardião Antigo (18, 4)' },
      { id: 'c5_resolver_guardiao', label: 'Compreender e harmonizar o Guardião Antigo em paz' },
    ],
  },
  {
    id: 'c5_m5_ultimo_encante',
    number: 5,
    title: 'Missão 5 · O Segredo do Último Encante',
    summary:
      'Recupere os registros antigos na câmara funda, descubra o objetivo real de Coronel Firmino, conclua a fuga pelo rio subterrâneo e abra a rota final.',
    objectives: [
      { id: 'c5_registros_antigos', label: 'Recolher os Registros Antigos na galeria leste (16, -13)' },
      { id: 'c5_fuga_rio_subterraneo', label: 'Concluir a Fuga pelo Rio Subterrâneo (19, -17)' },
      { id: 'c5_rota_ultimo_encante', label: 'Desbloquear a passagem para O Último Encante (24, 4)' },
    ],
  },
];

export const CHAPTER5_SIDE_OBJECTIVES: MissionObjective[] = [
  {
    id: 'c5_side_sombras_observadas',
    label: 'Secundária: Observar e dissipar 2 Sombras da Floresta com a Lamparina ou Visão',
  },
  {
    id: 'c5_side_cristais_seiva',
    label: 'Secundária: Coletar Seiva Luminosa e Cristais nas áreas elevadas de difícil acesso',
  },
];

export const CHAPTER5_WORLD_POINTS: WorldPoint[] = [
  {
    id: 'passagem_volta_cidade',
    name: 'Passagem · Retorno à Cidade da Borracha',
    category: 'passage',
    actionLabel: 'Voltar para a Fase 4 (A Cidade da Borracha)',
    description:
      'Canal oculto na margem oeste que retorna ao Porto de Vila Esperança.',
    position: [-25.0, 13.5],
    radius: 3.6,
    repeatable: true,
    passageTo: 4,
  },
  {
    id: 'c5_atracadouro_inicial',
    name: 'Atracadouro da Margem Luminosa',
    category: 'clue',
    actionLabel: 'Desembarcar e inspecionar a margem brilhante',
    description:
      'As águas cintilam sob raízes expostas sem vento. Marcas de passos antigos seguem rumo às pedras entalhadas.',
    position: [-22.0, 12.0],
    radius: 3.4,
    repeatable: false,
    rewards: [
      { itemId: 'oleo_querosene', quantity: 1 },
      { itemId: 'madeira_calafeto', quantity: 1 },
    ],
  },
  {
    id: 'c5_sinais_raiz',
    name: 'Sinais Antigos da Ponte de Raízes',
    category: 'clue',
    actionLabel: 'Examinar inscrições e identificar caminho seguro',
    description:
      'Glifos esculpidos nas raízes gigantes revelam a passagem firme sobre o córrego luminoso em direção a Aruã.',
    position: [-15.5, 7.5],
    radius: 3.3,
    repeatable: false,
    rewards: [{ itemId: 'seiva_luminosa', quantity: 1 }],
  },
  {
    id: 'c5_arua_guardiao',
    name: 'Aruã · Guardião da Passagem Antiga',
    category: 'npc',
    actionLabel: 'Conversar com Aruã',
    description:
      'Guardião silencioso dos limiares da Terra dos Encantados. Observa as intenções de quem cruza as raízes.',
    position: [-9.5, 3.5],
    radius: 3.5,
    repeatable: true,
  },
  {
    id: 'c5_maira_territorio',
    name: 'Maíra · Mirante da Lagoa Viva',
    category: 'npc',
    actionLabel: 'Conversar com Maíra',
    description:
      'Maíra estuda os reflexos luminosos que ligam o Mapinguari, a Cobra Grande e o desequilíbrio do território.',
    position: [-4.0, 9.5],
    radius: 3.4,
    repeatable: true,
  },
  {
    id: 'c5_fonte_luminosa',
    name: 'Nascente e Fogueira dos Antigos',
    category: 'shelter',
    actionLabel: 'Descansar, hidratar e reabastecer lamparina',
    description:
      'Abrigo natural entre raízes retorcidas e águas puras. Restaura Saúde, Água, Lucidez e Óleo.',
    position: [-13.0, -1.5],
    radius: 3.4,
    repeatable: true,
  },
  {
    id: 'c5_seiva_planalto',
    name: 'Platô Elevado · Seiva Luminosa e Cristais',
    category: 'resource',
    actionLabel: 'Coletar Seiva Luminosa, Cristais e Flechas',
    description:
      'Afloramento rochoso de difícil acesso onde crescem fungos brilhantes, seiva rara e tábuas de calafeto.',
    position: [-17.2, -13.5],
    radius: 3.3,
    repeatable: false,
    rewards: [
      { itemId: 'seiva_luminosa', quantity: 2 },
      { itemId: 'cristal_encantado', quantity: 2 },
      { itemId: 'flecha_taquara', quantity: 6 },
      { itemId: 'madeira_calafeto', quantity: 2 },
    ],
  },
  {
    id: 'c5_entrada_caverna',
    name: 'Passagem Estreita · Boca da Caverna',
    category: 'clue',
    actionLabel: 'Examinar a entrada do Rio Subterrâneo',
    description:
      'Fenda estreita entre rochedos úmidos por onde ecoa a correnteza subterrânea. Acenda a lamparina [L] lá dentro!',
    position: [-8.0, -5.2],
    radius: 3.3,
    repeatable: false,
  },
  {
    id: 'c5_barco_subterraneo',
    name: 'Pequeno Barco do Rio Subterrâneo',
    category: 'canoe',
    actionLabel: 'Embarcar / Desembarcar do barco subterrâneo',
    description:
      'Pequena embarcação entalhada atracada na galeria inundada para explorar o Rio Subterrâneo.',
    position: [-6.5, -11.8],
    radius: 3.5,
    repeatable: true,
  },
  {
    id: 'c5_simbolos_subterraneos',
    name: 'Câmara Submersa · Símbolos Antigos',
    category: 'submerged',
    actionLabel: 'Investigar os símbolos antigos na caverna',
    description:
      'Estelas de cristal sob a água reluzente registram a correnteza que alimenta todos os rios encantados.',
    position: [7.5, -16.8],
    radius: 3.6,
    repeatable: false,
    rewards: [
      { itemId: 'cristal_encantado', quantity: 2 },
      { itemId: 'fragmentos_simbolos', quantity: 1 },
    ],
  },
  {
    id: 'c5_registros_antigos',
    name: 'Galeria Leste · Registros do Último Encante',
    category: 'mission',
    actionLabel: 'Recolher Registros Antigos e cartas de Firmino',
    description:
      'Tábuas ancestrais e um diário perdido da expedição anterior de Coronel Firmino revelando seu plano de capturar a fonte do Encante.',
    position: [16.5, -13.2],
    radius: 3.5,
    repeatable: false,
    rewards: [
      { itemId: 'registros_encante', quantity: 1 },
      { itemId: 'oleo_querosene', quantity: 1 },
    ],
  },
  {
    id: 'c5_pedra_memoria_1',
    name: '1ª Pedra da Memória · Cachoeira do Véu',
    category: 'shrine',
    actionLabel: 'Despertar a 1ª Pedra da Memória',
    description:
      'Monólito coberto por gotículas brilhantes junto à cachoeira. Aproxime-se com a Lamparina acesa [L] ou use Visão/Flecha para sintonizá-lo.',
    position: [4.0, 14.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'seiva_luminosa', quantity: 1 }],
  },
  {
    id: 'c5_pedra_memoria_2',
    name: '2ª Pedra da Memória · Ruínas Antigas',
    category: 'shrine',
    actionLabel: 'Despertar a 2ª Pedra da Memória',
    description:
      'Pilar entalhado em ruínas ancestrais sob vigília de um Guardião das Pedras. Observe com calma ou harmonize o cristal ressonante.',
    position: [9.5, 1.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'cristal_encantado', quantity: 1 }],
  },
  {
    id: 'c5_pedra_memoria_3',
    name: '3ª Pedra da Memória · Planalto das Raízes',
    category: 'shrine',
    actionLabel: 'Despertar a 3ª Pedra da Memória',
    description:
      'Altar no rochedo elevado a sudeste que completa a memória viva entre o Mapinguari e a Cobra Grande.',
    position: [15.5, 16.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'ervas_medicinais', quantity: 2 }],
  },
  {
    id: 'c5_guardiao_antigo',
    name: 'Limiar do Guardião Antigo',
    category: 'shrine',
    actionLabel: 'Dialogar e enfrentar a prova do Guardião Antigo',
    description:
      'Entidade colossal de pedra, raízes e luz azulada que protege a entrada rumo ao Último Encante.',
    position: [18.5, 4.0],
    radius: 4.0,
    repeatable: true,
  },
  {
    id: 'c5_barco_fuga_subterranea',
    name: 'Embarcação · Fuga pelo Rio Subterrâneo',
    category: 'canoe',
    actionLabel: 'Pressione E para concluir a Fuga pelo Rio Subterrâneo',
    description:
      'Barco de madeira iluminado no cais leste da caverna (19, -17) para romper as corredeiras subterrâneas e desbloquear O Último Encante.',
    position: [19.5, -17.5],
    radius: 4.5,
    repeatable: true,
  },
  {
    id: 'passagem_ultimo_encante',
    name: 'Passagem · O Último Encante (Capítulo VI)',
    category: 'passage',
    actionLabel: 'Passagem para O Último Encante (Fase 6)',
    description:
      'Arco monumental além do Guardião Antigo (24, 4) que conduz ao capítulo final: O Último Encante.',
    position: [23.8, 4.0],
    radius: 4.0,
    repeatable: true,
    passageTo: 6,
  },
];

export function createInitialChapter5Progress(): Chapter5Progress {
  return {
    activeMissionId: 'c5_m1_chegada',
    completedObjectives: [],
    sideObjectives: [],
    inSubBoat: false,
    subBoatPosition: [-6.5, -13.5],
    memoryStonesInvestigated: 0,
    shadowsObserved: 0,
    ancientGuardianResolved: false,
    ancientRecordsFound: false,
    subterraneanEscapeCompleted: false,
    chapter6PassageUnlocked: false,
    chapter5Completed: false,
  };
}

export const CHAPTER5_DIALOGUES: Record<string, DialogueNode> = {
  arua_encontro_1: {
    id: 'arua_encontro_1',
    speakerName: 'Aruã',
    speakerRole: 'Guardião da Passagem Antiga',
    speakerAccent: '#62d9b8',
    paragraphs: [
      'Aruã ergue o cajado de pedra-sabão antes de responder, avaliando os passos leves de Iara e Tainá sobre as raízes luminosas.',
      '“Poucos forasteiros cruzam a neblina sem ferir as raízes. Não chamem este lugar de esconderijo — esta é a Terra dos Encantados, onde as águas lembram tudo o que a mata já sofreu. Sigam primeiro para a fenda ao norte se têm coragem de ouvir o Rio Subterrâneo, ou falem com a mulher junto à lagoa.”',
    ],
    choices: [
      {
        id: 'arua_ask_signs',
        label: '“Por que as águas brilham e as árvores se movem sem vento?”',
        nextNodeId: 'arua_sinais_resposta',
        effectTag: 'c5_arua_met',
      },
      {
        id: 'arua_ask_later',
        label: 'Vamos respeitar os sinais e investigar a caverna.',
        nextNodeId: null,
        effectTag: 'c5_arua_met',
      },
    ],
  },
  arua_sinais_resposta: {
    id: 'arua_sinais_resposta',
    speakerName: 'Aruã',
    speakerRole: 'Guardião da Passagem Antiga',
    speakerAccent: '#62d9b8',
    paragraphs: [
      '“Porque o pulso embaixo da terra está agitado. Alguém cavou marcas de ferro além das cavernas há muitas luas — e desde então os Guardiões das Pedras não dormem mais em paz.”',
      '“Não enfrentem esses guardiões com fúria. Observem a luz, respeitem o ritmo da água, e quando tiverem visto o que dorme sob a caverna, voltem a falar comigo.”',
    ],
    choices: [
      {
        id: 'arua_totem_receive',
        label: 'Prometemos observar e proteger este território.',
        hint: 'Recebe o Sinal de Aruã para dialogar com os Guardiões',
        nextNodeId: null,
        effectTag: 'c5_arua_totem',
      },
    ],
  },
  arua_retorno_avancado: {
    id: 'arua_retorno_avancado',
    speakerName: 'Aruã',
    speakerRole: 'Guardião da Passagem Antiga',
    speakerAccent: '#62d9b8',
    paragraphs: [
      '“Vejo nos olhos de vocês a luz fria das galerias subterrâneas e o reflexo das Pedras da Memória. Agora já entendem por que não entreguei todas as respostas na primeira palavra.”',
      '“Coronel Firmino não buscava apenas borracha: ele queria aprisionar a nascente que alimenta o Mapinguari e a Cobra Grande, acreditando que dobraria a floresta ao seu comando. Só quem respeita o Guardião Antigo a leste poderá alcançar os registros e abrir o caminho do Último Encante.”',
    ],
    choices: [
      {
        id: 'arua_ok_avancado',
        label: 'Encontraremos o Guardião Antigo e impediremos o plano de Firmino.',
        nextNodeId: null,
      },
    ],
  },
  maira_terra_encantados: {
    id: 'maira_terra_encantados',
    speakerName: 'Maíra',
    speakerRole: 'Intérprete da Memória Ancestral',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Iara, Tainá... aqui tudo o que vivemos até agora ganha sentido. Vejam os filetes de luz correndo sob a água: é a mesma corrente espiritual que une o Mapinguari, guarda das raízes secas, à Cobra Grande, senhora das veias fluviais.”',
      '“Quando Firmino detonou barrancas no Rio das Almas e planejou invadir esta região, abriu uma ferida no próprio centro da rede. Investiguem as três Pedras da Memória — na Cachoeira, nas Ruínas e no Planalto — e o Rio Subterrâneo. Cada inscrição guarda um pedaço do que está rompendo o equilíbrio.”',
    ],
    choices: [
      {
        id: 'maira_ch5_ask_balance',
        label: '“Como podemos restaurar o equilíbrio sem despertar a ira das entidades?”',
        nextNodeId: 'maira_ch5_balance_reply',
        effectTag: 'c5_maira_talked',
      },
      {
        id: 'maira_ch5_close',
        label: 'Vamos reunir as memórias e investigar os registros antigos.',
        nextNodeId: null,
        effectTag: 'c5_maira_talked',
      },
    ],
  },
  maira_ch5_balance_reply: {
    id: 'maira_ch5_balance_reply',
    speakerName: 'Maíra',
    speakerRole: 'Intérprete da Memória Ancestral',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Com lucidez e observação. As Sombras da Floresta recuam quando são encaradas pela luz serena; os Guardiões das Pedras respondem à harmonia da lamparina, aos rituais de proteção ou ao som limpo dos cristais.”',
      '“E diante do Guardião Antigo, no limiar leste, mostrem que conhecem a memória das pedras — ele não é um monstro para ser abatido, mas um juiz silencioso do Encante.”',
    ],
    choices: [
      {
        id: 'maira_ch5_done',
        label: 'Seguiremos esse caminho de respeito e vigilância.',
        nextNodeId: null,
      },
    ],
  },
  guardiao_antigo_encontro: {
    id: 'guardiao_antigo_encontro',
    speakerName: 'O Guardião Antigo',
    speakerRole: 'Sentinela do Último Encante',
    speakerAccent: '#62d6f0',
    paragraphs: [
      'O colosso de rocha musgosa, raízes vivas e quartzo azulado inclina a fronte silenciosa. Cada passo seu faz a água do vale tremer em círculos luminosos, mas seus olhos não ardem em fúria — eles aguardam uma resposta.',
      '“Muitos vieram com pólvora e ferro para tomar a fonte. Outros fugiram diante da primeira sombra. O que trazem diante do limiar do Último Encante?”',
    ],
    choices: [
      {
        id: 'guardiao_compreender_pedras',
        label: 'Apresentar o conhecimento das 3 Pedras da Memória e o Sinal de Aruã em paz.',
        hint: 'Requer as 3 Pedras da Memória investigadas',
        requiresItemId: 'totem_arua',
        nextNodeId: 'guardiao_antigo_resolvido',
        effectTag: 'c5_guardiao_paz',
      },
      {
        id: 'guardiao_oferecer_seiva',
        label: 'Oferecer Seiva Luminosa e prometer proteger a conexão entre Mapinguari e Cobra Grande.',
        hint: 'Requer 1x Seiva Luminosa',
        requiresItemId: 'seiva_luminosa',
        nextNodeId: 'guardiao_antigo_resolvido',
        effectTag: 'c5_guardiao_seiva',
      },
      {
        id: 'guardiao_observar_recuar',
        label: 'Observar em silêncio e recuar para investigar melhor as Pedras da Memória.',
        nextNodeId: null,
        effectTag: 'c5_guardiao_found',
      },
    ],
  },
  guardiao_antigo_resolvido: {
    id: 'guardiao_antigo_resolvido',
    speakerName: 'O Guardião Antigo',
    speakerRole: 'Sentinela do Último Encante',
    speakerAccent: '#62d6f0',
    paragraphs: [
      'As veias azuladas nos braços do Guardião Antigo se aquietam em uma cadência serena. Ele afasta os pilares de raiz que bloqueavam o santuário.',
      '“Vocês não vieram para possuir a mata, nem para calar os encantados pela força. A fonte que sustenta o Mapinguari e a Cobra Grande foi ferida nas galerias subterrâneas pelos marcos de Coronel Firmino. Recolham os Registros Antigos na galeria leste e atravessem a correnteza subterrânea: o Último Encante aguardará por vocês.”',
    ],
    choices: [
      {
        id: 'guardiao_antigo_fim',
        label: 'Agradecer ao Guardião Antigo e seguir rumo aos Registros e à fuga.',
        nextNodeId: null,
      },
    ],
  },
};

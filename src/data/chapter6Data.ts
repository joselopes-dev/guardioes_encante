import {
  CampaignContinuity,
  Chapter2Progress,
  Chapter3Progress,
  Chapter4Progress,
  Chapter5Progress,
  Chapter6MissionId,
  Chapter6Progress,
  DialogueNode,
  EndingId,
  GenericMissionDef,
  MissionObjective,
  NarrativeBeat,
  WorldPoint,
} from '../types/game';
import { GAME_ASSETS } from './gameData';

export const CHAPTER6_LOCATION_NAME = 'O Último Encante · Santuário do Coração';

export const CHAPTER6_NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'ch6_chegada_coracao',
    chapterLabel: 'Capítulo VI · O Último Encante',
    title: 'Onde Começam Todas as Águas e Raízes',
    paragraphs: [
      'Atravessando as corredeiras do Rio Subterrâneo e cruzando o arco monumental além do Guardião Antigo, Iara e Tainá adentram o território mais antigo da floresta: O Último Encante.',
      'Aqui repousa o Coração do Encante — um santuário colossal onde raízes gigantescas, cachoeiras luminosas e ruínas ancestrais ligam em um único pulso as águas da Cobra Grande e as matas do Mapinguari.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Santuário ancestral do Último Encante envolvido em neblina e luz dourada',
  },
  {
    id: 'ch6_ameaca_final',
    chapterLabel: 'O Confronto Decisivo',
    title: 'A Ganância Contra o Equilíbrio Vivo',
    paragraphs: [
      'Mas Coronel Firmino já rompeu a fronteira leste com homens armados, pólvora e marcos de ferro, corrompendo as margens sagradas para subjugar a nascente do Encante.',
      'Ao lado de Aruã, Maíra, Anselmo e todos os que sobreviveram até aqui, Iara e Tainá precisam restaurar os sítios de proteção, deter a invasão final e decidir o destino definitivo da Amazônia.',
    ],
    imageUrl: GAME_ASSETS.threatMapinguari,
    imageAlt: 'Despertar conjunto dos guardiões diante da ameaça ao Coração do Encante',
  },
];

export const CHAPTER6_LOADING_TIPS: string[] = [
  'As escolhas e resgates feitos em capítulos anteriores afetam diretamente os aliados presentes no refúgio e o desfecho da campanha.',
  'Restaure os 3 Sítios de Proteção (Oeste, Norte e Leste) e desative os marcos de sabotagem para curar o ambiente e fortalecer o Coração do Encante.',
  'No Acampamento Avançado de Firmino (sudeste), liberte os cativos e recupere as Ordens Finais antes de enfrentar a invasão na Ponte Sagrada (X: 6, Z: -1).',
  'Durante a invasão na ponte, use flechas de taquara, a Barreira Mística de Iara ou esquivas para repelir os guardas de Firmino sem perder a posição.',
  'Você pode retornar a qualquer capítulo anterior pelo portal oeste (X: -28, Z: 2) ou pelo menu Fases e Passagens.',
];

export interface Chapter6MissionDef extends GenericMissionDef {
  id: Chapter6MissionId;
}

export const CHAPTER6_MISSIONS: Chapter6MissionDef[] = [
  {
    id: 'c6_m1_chegada',
    number: 1,
    title: 'Missão 1 · A Chegada ao Último Encante',
    summary:
      'Examine as marcas de destruição na entrada do vale, reúna-se com Maíra e Aruã no conselho e localize o Coração do Encante.',
    objectives: [
      { id: 'c6_examinar_destruicao', label: 'Examinar os sinais de destruição na trilha oeste (-23, 1)' },
      { id: 'c6_falar_maira_arua', label: 'Consultar Maíra e Aruã no Conselho do Santuário (-9, 4)' },
      { id: 'c6_localizar_coracao', label: 'Avistar o Coração do Encante no centro do vale (0, 0)' },
    ],
  },
  {
    id: 'c6_m2_ultimos_guardioes',
    number: 2,
    title: 'Missão 2 · Os Últimos Guardiões',
    summary:
      'Investigue os vestígios do Mapinguari e da Cobra Grande no território e restaure os 3 Sítios de Proteção corrompidos.',
    objectives: [
      { id: 'c6_sinais_mapinguari', label: 'Examinar os rastros do Mapinguari nas raízes oeste (-18, -14)' },
      { id: 'c6_lago_cobra_grande', label: 'Observar a Lagoa da Cobra Grande ao sul (-5, 17)' },
      { id: 'c6_protecao_oeste', label: 'Restaurar o 1º Sítio de Proteção · Raiz Oeste (-11, -9)' },
      { id: 'c6_protecao_norte', label: 'Restaurar o 2º Sítio de Proteção · Gruta Norte (0, -15)' },
      { id: 'c6_protecao_leste', label: 'Restaurar o 3º Sítio de Proteção · Ruína Leste (12, 11)' },
    ],
  },
  {
    id: 'c6_m3_exercito_coronel',
    number: 3,
    title: 'Missão 3 · O Exército do Coronel',
    summary:
      'Infiltre-se no acampamento fortificado de Coronel Firmino a leste, liberte os trabalhadores presos e recupere suas ordens finais.',
    objectives: [
      { id: 'c6_acampamento_firmino', label: 'Infiltrar-se no Acampamento Avançado de Firmino (20, -14)' },
      { id: 'c6_libertar_cativos_c6', label: 'Libertar os trabalhadores mantidos no acampamento (24, -10)' },
      { id: 'c6_planos_finais_firmino', label: 'Recuperar as Ordens Finais de Coronel Firmino (22, -18)' },
    ],
  },
  {
    id: 'c6_m4_ultima_defesa',
    number: 4,
    title: 'Missão 4 · A Última Defesa',
    summary:
      'Defenda o acesso ao santuário contra a invasão armada de Firmino (Etapa A) e proteja os aliados enquanto Mapinguari e Cobra Grande despertam juntos (Etapa B).',
    objectives: [
      { id: 'c6_defender_ponte', label: 'Etapa A · Repelir a invasão na Ponte do Santuário (6, -1)' },
      { id: 'c6_proteger_aliados_despertar', label: 'Etapa B · Testemunhar e estabilizar o Despertar dos Guardiões' },
    ],
  },
  {
    id: 'c6_m5_coracao_encante',
    number: 5,
    title: 'Missão 5 · O Coração do Encante',
    summary:
      'Confronte Coronel Firmino diante do santuário (Etapa C) e alcance o Coração do Encante para selar o destino final da campanha.',
    objectives: [
      { id: 'c6_confrontar_firmino', label: 'Confrontar Coronel Firmino diante do santuário (11, 2)' },
      { id: 'c6_decisao_final', label: 'Realizar a Decisão Final no Coração do Encante (0, 0)' },
    ],
  },
];

export const CHAPTER6_SIDE_OBJECTIVES: MissionObjective[] = [
  {
    id: 'c6_side_reencontro_anselmo',
    label: 'Secundária: Reencontrar Anselmo e os sobreviventes salvos no Refúgio Oeste (-16, -4)',
  },
  {
    id: 'c6_side_reflexao_iara_taina',
    label: 'Secundária: Compartilhar a memória da jornada entre Iara e Tainá no Mirante Ancestral (-14, 9)',
  },
  {
    id: 'c6_side_sabotagem_santuario',
    label: 'Secundária: Desativar as estacas de ferro e pólvora de Firmino junto à Gruta Norte (5, -21)',
  },
];

export const CHAPTER6_WORLD_POINTS: WorldPoint[] = [
  {
    id: 'passagem_volta_encantados',
    name: 'Passagem · Retorno à Terra dos Encantados',
    category: 'passage',
    actionLabel: 'Voltar para a Fase 5 (A Terra dos Encantados)',
    description:
      'Portal de pedra musgosa a oeste que regressa ao território das cavernas e do Guardião Antigo.',
    position: [-28.0, 2.0],
    radius: 3.8,
    repeatable: true,
    passageTo: 5,
  },
  {
    id: 'c6_limiar_destruicao',
    name: 'Limiar Devastado · Rastros de Invasão',
    category: 'clue',
    actionLabel: 'Examinar árvores abatidas e caixotes abandonados',
    description:
      'Árvores centenárias derrubadas a machado e marcas de pólvora fresca confirmam que os homens de Coronel Firmino chegaram antes até aqui.',
    position: [-23.5, 1.5],
    radius: 3.5,
    repeatable: false,
    rewards: [{ itemId: 'oleo_querosene', quantity: 1 }],
  },
  {
    id: 'c6_suprimentos_santuario',
    name: 'Jardim das Folhas Brilhantes e Aljava Antiga',
    category: 'resource',
    actionLabel: 'Colher Folhas do Santuário, flechas e ervas',
    description:
      'Plantas medicinais raras, flechas de taquara e seiva luminosa preservadas à sombra das raízes elevadas.',
    position: [-21.0, 13.0],
    radius: 3.4,
    repeatable: false,
    rewards: [
      { itemId: 'erva_santuario', quantity: 2 },
      { itemId: 'ervas_medicinais', quantity: 2 },
      { itemId: 'flecha_taquara', quantity: 8 },
      { itemId: 'copaiba', quantity: 2 },
    ],
  },
  {
    id: 'c6_refugio_anselmo',
    name: 'Refúgio dos Sobreviventes · Anselmo e Resgatados',
    category: 'npc',
    actionLabel: 'Conversar com Anselmo e os aliados reunidos',
    description:
      'Abrigo erguido entre raízes protetoras onde Anselmo e os trabalhadores salvos ao longo da campanha se protegem da invasão.',
    position: [-16.0, -4.5],
    radius: 3.6,
    repeatable: true,
  },
  {
    id: 'c6_mirante_iara_taina',
    name: 'Mirante Ancestral · Braseiro de Iara e Tainá',
    category: 'shelter',
    actionLabel: 'Descansar e relembrar a jornada com sua companheira',
    description:
      'Fogueira serena voltada para o vale do Coração do Encante. Restaura Saúde, Fôlego, Água, Lucidez e Óleo.',
    position: [-14.5, 9.5],
    radius: 3.6,
    repeatable: true,
  },
  {
    id: 'c6_conselho_maira_arua',
    name: 'Conselho do Santuário · Maíra e Aruã',
    category: 'npc',
    actionLabel: 'Dialogar com Maíra e Aruã',
    description:
      'Maíra e Aruã vigiam as correntes espirituais do vale enquanto o Coração do Encante luta para não colapsar.',
    position: [-9.5, 4.5],
    radius: 3.6,
    repeatable: true,
  },
  {
    id: 'c6_trilha_mapinguari',
    name: 'Trilha das Raízes Partidas · Mapinguari',
    category: 'clue',
    actionLabel: 'Inspecionar pegadas profundas e marcas protetoras',
    description:
      'As pegadas colossais do Mapinguari circundam este setor sem ferir as plantas sagradas — ele tenta conter o avanço do ferro vindo do leste.',
    position: [-18.0, -14.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'seiva_luminosa', quantity: 1 }],
  },
  {
    id: 'c6_lago_cobra_grande',
    name: 'Lagoa Profunda da Cobra Grande',
    category: 'water',
    actionLabel: 'Observar as águas escuras e saciar a sede',
    description:
      'Sob o véu da cachoeira sul, grandes ondulações douradas revelam a vigilância silenciosa da Cobra Grande. Restaura Água e Fôlego.',
    position: [-5.0, 17.5],
    radius: 3.8,
    repeatable: true,
  },
  {
    id: 'c6_sitio_protecao_oeste',
    name: '1º Sítio de Proteção · Raiz Oeste',
    category: 'shrine',
    actionLabel: 'Purificar e restaurar o Sítio Oeste',
    description:
      'Monólito coberto por lodo escuro e estacas de ferro. Ao purificá-lo, a vegetação ao redor volta a irradiar vida.',
    position: [-11.5, -9.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'erva_santuario', quantity: 1 }],
  },
  {
    id: 'c6_sitio_protecao_norte',
    name: '2º Sítio de Proteção · Gruta do Eco',
    category: 'shrine',
    actionLabel: 'Purificar e restaurar o Sítio Norte',
    description:
      'Câmara natural de quartzo azulado sufocada por fumaça de pólvora. Restaurá-la devolve o som limpo das águas.',
    position: [0.5, -15.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'cristal_encantado', quantity: 1 }],
  },
  {
    id: 'c6_sitio_protecao_leste',
    name: '3º Sítio de Proteção · Ruína das Águas',
    category: 'shrine',
    actionLabel: 'Purificar e restaurar o Sítio Leste',
    description:
      'Pedestal antigo às margens do rio luminoso onde os guardas de Firmino abriram valas. Restaure a ligação com o Coração.',
    position: [12.5, 11.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'seiva_luminosa', quantity: 1 }],
  },
  {
    id: 'c6_sabotagem_ferro_norte',
    name: 'Estacas e Pólvora de Sabotagem · Norte',
    category: 'mission',
    actionLabel: 'Arrancar estacas de ferro e inutilizar pólvora',
    description:
      'Mecanismo cravado na rocha da gruta norte para drenar o fluxo subterrâneo que alimenta o Coração do Encante.',
    position: [5.0, -21.0],
    radius: 3.6,
    repeatable: false,
    rewards: [
      { itemId: 'cipo_madeira', quantity: 2 },
      { itemId: 'oleo_querosene', quantity: 1 },
    ],
  },
  {
    id: 'c6_acampamento_firmino_sul',
    name: 'Acampamento Fortificado de Coronel Firmino',
    category: 'clue',
    actionLabel: 'Reconhecer o perímetro e caixotes militares',
    description:
      'Base avançada erguida com paliçadas, lampiões de óleo, munição e vigias armados para tomar o santuário central.',
    position: [20.5, -14.5],
    radius: 3.8,
    repeatable: false,
    rewards: [{ itemId: 'flecha_taquara', quantity: 6 }],
  },
  {
    id: 'c6_trabalhadores_c6',
    name: 'Cercado dos Trabalhadores · Acampamento Leste',
    category: 'rescue',
    actionLabel: 'Cortar amarras e libertar os trabalhadores',
    description:
      'Seringueiros trazidos à força da Cidade da Borracha para abrir picadas até o Coração do Encante.',
    position: [24.0, -10.0],
    radius: 3.7,
    repeatable: false,
    rewards: [{ itemId: 'farinha_mandioca', quantity: 2 }],
  },
  {
    id: 'c6_planos_finais',
    name: 'Tenda de Comando · Ordens Finais de Firmino',
    category: 'mission',
    actionLabel: 'Recolher Ordens Finais e dossiê de invasão',
    description:
      'Cartas assinadas por Coronel Firmino ordenando a captura definitiva do núcleo vivo do Encante, custe o que custar.',
    position: [22.5, -18.5],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'planos_finais_firmino', quantity: 1 }],
  },
  {
    id: 'c6_posto_defesa_ponte',
    name: 'Ponte do Santuário · Barricada (Etapa A)',
    category: 'mission',
    actionLabel: 'Etapa A: Iniciar / Reforçar Defesa da Ponte do Santuário (6, -1)',
    description:
      'Passagem estreita sobre o rio luminoso por onde marcham as forças de Coronel Firmino contra o santuário.',
    position: [6.5, -1.0],
    radius: 4.8,
    repeatable: true,
  },
  {
    id: 'c6_coronel_firmino_final',
    name: 'Coronel Firmino · Confronto no Limiar',
    category: 'npc',
    actionLabel: 'Confrontar Coronel Firmino',
    description:
      'Encurralado entre as ruínas iluminadas pelo despertar dos guardiões, Coronel Firmino exige o domínio do Coração do Encante.',
    position: [11.5, 2.5],
    radius: 3.8,
    repeatable: true,
  },
  {
    id: 'c6_coracao_ultimo_encante',
    name: 'O Coração do Encante · Santuário Central',
    category: 'shrine',
    actionLabel: 'Aproximar-se do Coração do Encante',
    description:
      'O núcleo primordial onde Mapinguari, Cobra Grande e o destino de toda a Amazônia convergem em uma decisão definitiva.',
    position: [0, 0],
    radius: 4.2,
    repeatable: true,
  },
];

export function createInitialChapter6Progress(): Chapter6Progress {
  return {
    activeMissionId: 'c6_m1_chegada',
    completedObjectives: [],
    sideObjectives: [],
    protectionSitesRestored: 0,
    sabotageStopped: false,
    workersFreed: 0,
    firminoPlansRecovered: false,
    firminoConfronted: false,
    confrontationStage: 'inactive',
    defenseWave: 0,
    endingReached: null,
    postGameExploring: false,
    chapter6Completed: false,
  };
}

export function buildAnselmoReunionDialogue(
  continuity: CampaignContinuity,
  ch2: Chapter2Progress,
  ch4: Chapter4Progress,
  ch6: Chapter6Progress
): DialogueNode {
  const rescuedCount = continuity.rescuedCharacters.length + ch6.workersFreed;
  const helpedVillage = ch2.choices.helpedVillagers;
  const freedInCh2 = ch2.choices.freedWorkers;
  const freedInCh4 = ch4.workersFreed > 0 || continuity.rescuedCharacters.includes('Bento');

  const lines: string[] = [];
  if (helpedVillage) {
    lines.push(
      'Anselmo aperta as mãos de Iara e Tainá com gratidão visível: “Desde que vocês ajudaram nossa gente em São Miguel das Águas, jamais esquecemos aquela noite. Quando soubemos que Firmino marchava para cá, viemos com os sobreviventes para vigiar a retaguarda.”'
    );
  } else {
    lines.push(
      'Anselmo mantém a lanterna erguida junto às raízes: “Seguimos os sinais rio acima até aqui. As águas escureceram quando os capatazes começaram a cravar ferro perto das grutas.”'
    );
  }

  if (freedInCh2 || freedInCh4 || rescuedCount > 0) {
    lines.push(
      `Ao redor do abrigo descansam Mateus, ${freedInCh4 ? 'Bento, Jonas e ' : ''}trabalhadores libertados ao longo da travessia (${Math.max(2, rescuedCount)} aliados protegidos). Todos estão prontos para guardar a passagem enquanto vocês enfrentam o exército do coronel.`
    );
  } else {
    lines.push(
      '“Muitos companheiros ficaram presos no acampamento leste de Firmino,” alerta Anselmo. “Se ainda puderem soltá-los antes do embate na ponte, eles nos ajudarão a segurar o refúgio.”'
    );
  }

  return {
    id: 'c6_anselmo_reunion',
    speakerName: 'Anselmo & Aliados',
    speakerRole: 'Refúgio dos Sobreviventes',
    speakerAccent: '#c89b4b',
    paragraphs: lines,
    choices: [
      {
        id: 'c6_anselmo_ok',
        label: '“Protejam o refúgio. Vamos restaurar os sítios de proteção e deter Firmino.”',
        nextNodeId: null,
        effectTag: 'c6_anselmo_met',
      },
    ],
  };
}

export function buildMairaAruaCouncilDialogue(
  ch5: Chapter5Progress,
  ch6: Chapter6Progress
): DialogueNode {
  const peacefulGuardian = ch5.ancientGuardianResolved;
  const restored = ch6.protectionSitesRestored;
  return {
    id: 'c6_maira_arua_council',
    speakerName: 'Maíra & Aruã',
    speakerRole: 'Conselho do Último Encante',
    speakerAccent: '#62d9b8',
    paragraphs: [
      peacefulGuardian
        ? 'Aruã inclina o cajado luminoso: “O Guardião Antigo contou às raízes que vocês atravessaram o limiar em paz. Aqui está o Selo Vivo do Último Encante — a força do território responde ao respeito que demonstraram.”'
        : 'Aruã aponta para o centro do vale: “O Coração do Encante treme sob o ferro de Firmino. Cada passo aqui decide se a floresta cura suas feridas ou se fecha para sempre.”',
      `Maíra observa o brilho instável das águas: “O Mapinguari e a Cobra Grande estão ambos despertos neste vale, mas cercados pela destruição dos homens. Restaurem os 3 Sítios de Proteção (${restored}/3 concluídos), desmontem o acampamento leste de Firmino e defendam a Ponte do Santuário antes de tocar o Coração do Encante.”`,
    ],
    choices: [
      {
        id: 'c6_council_seal',
        label: 'Receber o Selo Vivo e assumir a defesa do Coração do Encante.',
        hint: 'Entrega o Selo Vivo do Último Encante e avança a Missão 1',
        nextNodeId: null,
        effectTag: 'c6_council_talked',
      },
    ],
  };
}

export function buildIaraTainaReflectionDialogue(
  ch1InteractedCount: number,
  continuity: CampaignContinuity
): DialogueNode {
  return {
    id: 'c6_iara_taina_reflection',
    speakerName: 'Iara & Tainá',
    speakerRole: 'Memória da Jornada · Mirante Ancestral',
    speakerAccent: '#c89b4b',
    paragraphs: [
      'Junto às brasas calmas do mirante, Iara ajusta sua lamparina enquanto Tainá apoia o arco de paxiúba sobre o joelho. Abaixo delas, o vale do Último Encante reflete luz esmeralda e dourada entre as copas.',
      `“Lembra da primeira noite no Seringal Velho, sob chuva e sem saber o que quebrava as árvores na neblina?” pergunta Iara. Tainá sorri com firmeza: “Desde o igarapé de São Miguel, da Sumaúma-Mãe e da Cidade da Borracha até este santuário, aprendemos que nenhum guardião da mata luta sozinho. Seja qual for o preço hoje, terminamos isso juntas.” (${continuity.unlockedChapters.length} regiões percorridas, ${ch1InteractedCount} memórias registradas).`,
    ],
    choices: [
      {
        id: 'c6_reflection_done',
        label: '“Pelas águas, pelas raízes e por quem ficou pelo caminho — vamos até o fim.”',
        nextNodeId: null,
        effectTag: 'c6_iara_taina_reflected',
      },
    ],
  };
}

export function buildFirminoFinalDialogue(
  ch4: Chapter4Progress,
  ch6: Chapter6Progress,
  continuity: CampaignContinuity
): DialogueNode {
  const hasPlans = ch6.firminoPlansRecovered || ch4.warehouseDocsFound;
  const freedWorkers = ch6.workersFreed > 0 || continuity.rescuedCharacters.length >= 2;

  return {
    id: 'c6_firmino_confront_node',
    speakerName: 'Coronel Firmino',
    speakerRole: 'Comandante da Expedição Armada',
    speakerAccent: '#d66e3a',
    paragraphs: [
      'Com o uniforme rasgado pela mata e cercado pelos rugidos do Mapinguari e pelo fulgor da Cobra Grande atrás das ruínas, Coronel Firmino aponta o revólver trêmulo para o santuário.',
      hasPlans
        ? '“Vocês carregam minhas próprias ordens e soltaram meus homens... mas não entendem o progresso! Com a força deste santuário nas mãos da Companhia, nenhum rio nem seringal voltaria a escapar do meu controle!”'
        : '“Afastem-se do santuário! Atravessei rios e gastei fortunas para chegar até a fonte do Encante — ninguém vai impedir que eu tome o que está sob essas raízes!”',
    ],
    choices: [
      {
        id: 'c6_firmino_expose_proof',
        label: 'Expor as Ordens Finais diante dos guardiões e exigir a rendição definitiva de Firmino.',
        hint: hasPlans
          ? 'Usa as provas recuperadas para enfraquecer totalmente a posição de Firmino'
          : 'Requer documentos de Firmino ou firmeza absoluta',
        requiresItemId: ch6.firminoPlansRecovered ? 'planos_finais_firmino' : undefined,
        nextNodeId: null,
        effectTag: 'c6_firmino_exposed',
      },
      {
        id: 'c6_firmino_mercy_banish',
        label: freedWorkers
          ? 'Obrigar Firmino a recuar com os sobreviventes livres como testemunhas de seus crimes.'
          : 'Forçar a retirada de Firmino e isolá-lo da fonte sagrada.',
        nextNodeId: null,
        effectTag: 'c6_firmino_banished',
      },
      {
        id: 'c6_firmino_fierce_repel',
        label: 'Romper sua última linha armada e expulsá-lo imediatamente pela força do santuário.',
        nextNodeId: null,
        effectTag: 'c6_firmino_repelled',
      },
    ],
  };
}

export function buildCoracaoFinalDialogue(
  ch2: Chapter2Progress,
  ch3: Chapter3Progress,
  ch5: Chapter5Progress,
  ch6: Chapter6Progress,
  continuity: CampaignContinuity
): DialogueNode {
  const isHarmonyReady =
    ch6.protectionSitesRestored >= 3 &&
    (ch6.sabotageStopped || ch2.cobraDisposition === 'apaziguada' || ch5.ancientGuardianResolved);

  const readinessNote = isHarmonyReady
    ? 'Todos os Sítios de Proteção irradiam luz limpa e os guardiões observam em sintonia.'
    : `Atenção: apenas ${ch6.protectionSitesRestored}/3 Sítios de Proteção foram restaurados — o santuário ainda está instável.`;

  return {
    id: 'c6_coracao_final_decision',
    speakerName: 'O Coração do Encante',
    speakerRole: 'Decisão Definitiva da Campanha',
    speakerAccent: '#62e6b8',
    paragraphs: [
      'Diante do altar vivo no centro do Último Encante, o Mapinguari ergue a silhueta ancestral pela margem oeste enquanto a Cobra Grande desliza pelas águas douradas a leste. Maíra, Aruã e os sobreviventes aguardam em silêncio.',
      `${readinessNote} Como Iara e Tainá selarão o destino do Último Encante? (Esta escolha combinada às decisões de toda a sua jornada determinará o encerramento oficial da campanha.)`,
    ],
    choices: [
      {
        id: 'c6_end_harmony',
        label: 'Restaurar o Pacto Vivo entre águas, raízes e comunidades através dos Sítios e do Selo.',
        hint: isHarmonyReady
          ? 'Caminho do Equilíbrio Restaurado (suas ações prepararam este pacto)'
          : 'Tenta restaurar o equilíbrio — sem os 3 sítios purificados, exigirá grande sacrifício',
        nextNodeId: null,
        effectTag: 'c6_decide_harmony',
      },
      {
        id: 'c6_end_sacrifice',
        label: 'Selar a entrada sagrada com a força vital das guardiãs para proteger o Encante para sempre.',
        hint: 'Caminho do Sacrifício Protetor — fecha as trilhas de exploração para sempre',
        nextNodeId: null,
        effectTag: 'c6_decide_sacrifice',
      },
      {
        id: 'c6_end_rupture',
        label: 'Descarregar o poder do núcleo para destruir os marcos invasores a qualquer custo.',
        hint: 'Caminho drástico — pode romper ou fragmentar o Último Encante',
        nextNodeId: null,
        effectTag: 'c6_decide_rupture',
      },
    ],
  };
}

export interface EndingSummaryMeta {
  id: EndingId;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
  description: string;
  protagonistsFate: string;
  guardiansFate: string;
  alliesFate: string;
  forestState: string;
}

export const ENDING_CATALOG: Record<EndingId, EndingSummaryMeta> = {
  equilibrio_restaurado: {
    id: 'equilibrio_restaurado',
    badge: 'Final 1 · O Melhor Desfecho',
    title: 'O Equilíbrio Restaurado',
    subtitle: 'Pacto Vivo Entre a Floresta, as Águas e os Ribeirinhos',
    accentColor: '#62e6b8',
    description:
      'Com os Sítios de Proteção purificados, as sabotagens desativadas e os trabalhadores libertados, o Coração do Encante floresce em esplendor absoluto. Coronel Firmino é detido diante das provas de seus crimes e a ganância sobre o território é encerrada em definitivo.',
    protagonistsFate:
      'Iara e Tainá tornam-se as Guardiãs reconhecidas do Encante — unindo a sabedoria das ervas, a proteção das trilhas ancestrais e a defesa das comunidades ribeirinhas.',
    guardiansFate:
      'O Mapinguari retorna às matas profundas e a Cobra Grande mergulha nas águas límpidas em serenidade mútua, ligados novamente pelo pulso íntegro do santuário.',
    alliesFate:
      'Anselmo, Maíra, Aruã, Bento, Mateus e os trabalhadores resgatados reconstroem São Miguel das Águas e protegem as passagens sem jamais ferir as raízes antigas.',
    forestState:
      'Floresta plenamente restaurada: neblina limpa, rios fosforescentes e copa ancestral vibrando em equilíbrio.',
  },
  sacrificio_floresta: {
    id: 'sacrificio_floresta',
    badge: 'Final 2 · Proteção Severa',
    title: 'O Sacrifício da Floresta',
    subtitle: 'O Encante Se Fecha Para Impedir Novos Invasores',
    accentColor: '#c89b4b',
    description:
      'Para impedir que qualquer expedição armada voltasse a alcançar o Coração do Encante, Iara e Tainá uniram sua energia ao Selo Ancestral, erguendo muralhas vivas de raízes e corredeiras intransponíveis ao redor de todo o território sagrado.',
    protagonistsFate:
      'Iara e Tainá permanecem como sentinelas solitárias na fronteira do vale oculto, guiando apenas quem respeita a mata e fechando para sempre as rotas comerciais.',
    guardiansFate:
      'Mapinguari e Cobra Grande mantêm vigília eterna e implacável nas fronteiras seladas; o Guardião Antigo fecha os caminhos subterrâneos para o mundo exterior.',
    alliesFate:
      'Os sobreviventes são conduzidos em segurança de volta a São Miguel das Águas por Maíra e Aruã, guardando na memória o preço pago pela liberdade da floresta.',
    forestState:
      'Floresta protegida porém fechada: neblina espessa oculta o vale inteiro sob um véu dourado silencioso.',
  },
  encante_perdido: {
    id: 'encante_perdido',
    badge: 'Final 3 · Consequência Severa',
    title: 'O Encante Perdido',
    subtitle: 'A Ruptura do Santuário e a Retirada das Águas',
    accentColor: '#d97a6c',
    description:
      'Ferido pela invasão armada e sem todos os Sítios purificados antes da descarga final do núcleo, o Coração do Encante se estilhaça em centelhas apagadas para negar seu poder à ganância de Coronel Firmino.',
    protagonistsFate:
      'Iara e Tainá sobrevivem à queda do santuário e conduzem os feridos para longe das ruínas, carregando o juramento amargo de reconstruir o respeito à Amazônia do zero.',
    guardiansFate:
      'Privados da fonte comum, o Mapinguari e a Cobra Grande recuam para os confins mais isolados da mata e do leito escuro dos rios, deixando o santuário em silêncio.',
    alliesFate:
      'Maíra e Aruã preservam os Registros Antigos para que futuras gerações nunca repitam a ruptura causada pela cobiça do ferro e da pólvora.',
    forestState:
      'Floresta marcada pela cicatriz da batalha: as luzes encantadas esmaecem e a mata entra em longo luto silencioso.',
  },
};

export function evaluateCampaignEnding(params: {
  finalChoice: 'harmony' | 'sacrifice' | 'rupture';
  continuity: CampaignContinuity;
  ch2: Chapter2Progress;
  ch3: Chapter3Progress;
  ch4: Chapter4Progress;
  ch5: Chapter5Progress;
  ch6: Chapter6Progress;
}): EndingId {
  const { finalChoice, continuity, ch2, ch3, ch4, ch5, ch6 } = params;

  if (finalChoice === 'rupture') {
    return 'encante_perdido';
  }

  let harmonyScore = 0;
  if (ch6.protectionSitesRestored >= 3) harmonyScore += 3;
  else if (ch6.protectionSitesRestored >= 2) harmonyScore += 1;

  if (ch6.sabotageStopped) harmonyScore += 1;
  if (ch6.workersFreed > 0) harmonyScore += 1;
  if (ch6.firminoPlansRecovered) harmonyScore += 1;
  if (ch6.firminoConfronted) harmonyScore += 1;

  if (ch2.cobraDisposition === 'apaziguada' || ch2.choices.cobraApproach === 'pacify') harmonyScore += 1;
  if (ch2.choices.helpedVillagers) harmonyScore += 1;
  if (ch2.choices.freedWorkers) harmonyScore += 1;
  if (ch3.guardianPacified || ch3.sealsHarmonized >= 3) harmonyScore += 1;
  if (ch4.workersFreed > 0 || ch4.warehouseDocsFound) harmonyScore += 1;
  if (ch5.ancientGuardianResolved) harmonyScore += 1;
  if (continuity.rescuedCharacters.length >= 2) harmonyScore += 1;

  if (finalChoice === 'harmony') {
    if (ch6.protectionSitesRestored >= 3 && harmonyScore >= 8) {
      return 'equilibrio_restaurado';
    }
    if (harmonyScore >= 5) {
      return 'sacrificio_floresta';
    }
    return 'encante_perdido';
  }

  // finalChoice === 'sacrifice'
  if (harmonyScore >= 4) {
    return 'sacrificio_floresta';
  }
  return 'encante_perdido';
}

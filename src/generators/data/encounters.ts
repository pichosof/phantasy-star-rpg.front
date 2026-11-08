/**
 * Encounters. Starfinder 1e (Core Rulebook, ch. 11): XP by CR and difficulty = CR relative to the
 * party's average level (APL). Habitats from the Bíblia de Biodiversidade de Motávia and the
 * Bestiário de Motávia AW 2284; SEED creatures only in bloom/eldritch zones and installations.
 */

export const XP_BY_CR: Record<string, number> = {
  '1/8': 50,
  '1/6': 65,
  '1/4': 100,
  '1/3': 135,
  '1/2': 200,
  '1': 400,
  '2': 600,
  '3': 800,
  '4': 1200,
  '5': 1600,
  '6': 2400,
  '7': 3200,
  '8': 4800,
  '9': 6400,
  '10': 9600,
  '11': 12800,
  '12': 19200,
  '13': 25600,
  '14': 38400,
  '15': 51200,
  '16': 76800,
  '17': 102400,
  '18': 153600,
  '19': 204800,
  '20': 307200,
  '21': 409600,
  '22': 614400,
  '23': 819200,
  '24': 1228800,
  '25': 1638400,
};

export const crValue = (cr: string) => (cr.includes('/') ? 1 / Number(cr.split('/')[1]) : Number(cr));

/** XP of an encounter whose CR is `cr` (fractions allowed). */
export function xpForCr(cr: number): number {
  if (cr < 1) {
    const key = Object.keys(XP_BY_CR).find((k) => Math.abs(crValue(k) - cr) < 0.02);
    return key ? XP_BY_CR[key] : 200;
  }
  return XP_BY_CR[String(Math.min(25, Math.round(cr)))] ?? 0;
}

export const DIFFICULTY = [
  { key: 'easy', label: 'Easy', delta: -1 },
  { key: 'average', label: 'Average', delta: 0 },
  { key: 'challenging', label: 'Challenging', delta: 1 },
  { key: 'hard', label: 'Hard', delta: 2 },
  { key: 'epic', label: 'Epic', delta: 3 },
] as const;

export type Biome =
  | 'Dunas Vivas'
  | 'Planícies de Cascalho e Sal'
  | 'Corredores Verdes Degradados'
  | 'Oásis Perfeitos'
  | 'Cânions e Ruínas Climáticas'
  | 'Submundo de Aquíferos'
  | 'Zonas Bloom do Seed'
  | 'Instalação SEED'
  | 'Zonas Eldritch Corrompidas'
  | 'Rota de caravana';

/** Bestiary species (names as in the bestiary) per biome, with relative frequency. */
export const BIOME_CREATURES: Record<Biome, readonly (readonly [string, number])[]> = {
  'Dunas Vivas': [
    ['Aranha-Leão', 4],
    ['Sink-Beetle', 4],
    ['Dune-Hopper', 2],
    ['Skelgra Jackal-Bug', 1],
  ],
  'Planícies de Cascalho e Sal': [
    ['Zerrak Mantis', 4],
    ['Krupp-Beetle', 2],
    ['Sky-Hooker', 2],
    ['Skelgra Jackal-Bug', 2],
  ],
  'Corredores Verdes Degradados': [
    ['Mirage Wasp', 4],
    ['Night-Moth Swarm', 3],
    ['Sila-Weaver', 2],
    ['Duh-Ant', 2],
  ],
  'Oásis Perfeitos': [
    ['Mirage Wasp', 3],
    ['Sila-Weaver', 3],
    ['Aranha-Leão', 2],
    ['Sky-Hooker', 1],
  ],
  'Cânions e Ruínas Climáticas': [
    ['Skelgra Jackal-Bug', 4],
    ['Razor-Centipede', 3],
    ['Sky-Hooker', 3],
    ['Duh-Ant', 2],
    ['Stone-Roach', 2],
    ['Zerrak Mantis', 2],
  ],
  'Submundo de Aquíferos': [
    ['Razor-Centipede', 3],
    ['Stone-Roach', 2],
    ['Depcen', 1],
    ['Ismounos', 1],
  ],
  'Zonas Bloom do Seed': [
    ['Flatterplant', 3],
    ['Flyscreamer', 2],
    ['Toadstool', 3],
    ['Shrieker', 2],
    ['Monsterfly', 3],
    ['Forced Fly', 2],
    ['Blob', 2],
    ['Meta Slug', 1],
  ],
  'Instalação SEED': [
    ['Xanafalgue', 4],
    ['Igglanova', 2],
    ['Zoran Bult', 2],
    ['Gicefalgue', 2],
    ['Guilgenova', 1],
    ['Zoran Bult Exarca', 1],
    ['Blob', 2],
    ['Fract Ooze', 1],
    ['Ismounos', 1],
    ['Depcen', 1],
    ['Tech Plant', 1],
  ],
  'Zonas Eldritch Corrompidas': [
    ['Gicefalgue', 2],
    ['Shrieker', 2],
    ['Flyscreamer', 2],
    ['Helex', 1],
    ['Monsterfly', 2],
  ],
  'Rota de caravana': [
    ['Skelgra Jackal-Bug', 3],
    ['Sky-Hooker', 3],
    ['Aranha-Leão', 2],
    ['Sink-Beetle', 2],
    ['Zerrak Mantis', 1],
    ['Mirage Wasp', 1],
  ],
};

/** Packs: species that show up in groups (bestiary notes: bands of 3–8, swarms, colonies). */
export const PACK_SPECIES = new Set([
  'Skelgra Jackal-Bug',
  'Duh-Ant',
  'Mirage Wasp',
  'Xanafalgue',
  'Monsterfly',
  'Blob',
  'Dune-Hopper',
  'Stone-Roach',
]);

const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export const TERRAIN: Record<Biome, string[]> = {
  'Dunas Vivas': lines(`
    Areia fofa: terreno difícil e risco de funil de Sink-Beetle.
    Crista de duna: quem estiver no alto tem visão longa, mas fica exposto.
    Vibração no solo denuncia passos pesados (Krupp).
    Duna em movimento: o chão escorrega devagar para o lado a cada rodada.
    Areia quente demais para quem está sem bota: ficar parado queima.
    Encosta íngreme: quem cair rola 6 m até a base.
    Vale entre dunas: sem visão além da próxima crista.
    Vento levanta areia na crista e corta a linha de visão a cada rodada.
    Buracos de Needle-Wyrmling furam o solo sem aviso.
    Carcaça meio enterrada serve de cobertura e atrai carniceiros.
    Rastro recente cruza o campo: alguém passou aqui há pouco.
    Areia cantante: cada passo faz um zumbido que denuncia movimento.
    Crosta fina sobre areia solta: quem corre afunda até o joelho.
    Tufos de junco-de-duna dão cobertura baixa.
    Um Sand-Mole escavou galerias rasas: o chão cede sob peso.
    Nenhuma sombra: combate longo sob o sol cansa.
    Pedra solitária no meio da areia, única posição firme por perto.
    Uma duna desabou: terreno difícil num raio de 9 m.
    Marcas antigas de caravana ajudam a manter a direção.
    O vento no cascalho do fundo cria vibrações falsas e confunde rastreadores.
  `),
  'Planícies de Cascalho e Sal': lines(`
    Cascalho solto: Acrobatics CD 12 para correr sem cair.
    Crosta de sal reflete o sol: ofuscamento ao meio-dia.
    Sem cobertura por centenas de metros.
    Salina rasa: poças de salmoura ardem em feridas abertas.
    Crosta fina sobre lama salgada: terreno difícil perto das poças.
    Blocos de sal do tamanho de um Krupp dão cobertura.
    Vento cruzado atira cascalho miúdo no rosto.
    Miragem no horizonte dificulta calcular distâncias.
    Glass-Lizards fogem em massa quando algo maior se aproxima.
    Trilha de caravana bem marcada: correr por ela é seguro.
    Sulcos antigos de irrigação rasgam a planície a cada 20 m.
    Salt-Snails cobrem o chão: cada passo faz barulho de casca quebrando.
    Placa de sal soa oca: embaixo há um vazio.
    Acampamento abandonado com cercas baixas de pedra.
    Cascalho cortante: quem estiver descalço sofre ao correr.
    O calor faz o ar tremer: ataques a longa distância ficam mais difíceis.
    Marcos de rota caídos servem de obstáculo baixo.
    Ravina rasa atravessa o campo, boa para avançar abaixado.
    Um evaporador antigo, enferrujado, ainda pinga salmoura.
    Terreno plano: ninguém consegue se esconder nem fugir sem ser visto.
  `),
  'Corredores Verdes Degradados': lines(`
    Vegetação densa: ocultação a 9 m.
    Canal de irrigação antigo, meio cheio de lodo (febre de lodo).
    Bombas antigas ainda funcionam e fazem barulho.
    Ervas altas: visão curta e passos abafados.
    Árvores mortas de pé, prontas para cair com um empurrão.
    Tubulação exposta solta vapor por fendas.
    Praga de Bark-Skimmer: cascas caem sobre quem passa.
    Reed-Mites cobrem os caules e sobem por quem fica parado.
    Cerca viva antiga forma um corredor com duas saídas.
    Lavoura abandonada com sulcos fundos.
    Lodo até o tornozelo: terreno difícil e sanguessugas.
    Biofiltro vivo rompido: cheiro forte e ar pesado.
    Night-Moths sobem em nuvem ao primeiro barulho e apagam as tochas.
    Comporta antiga: quem a abrir alaga o canal em 1d4 rodadas.
    Estufa em ruínas, com vidro quebrado por todo o chão.
    Silo caído serve de cobertura total para um grupo pequeno.
    As primeiras flores de bloom aparecem: o Seed já chegou aqui.
    Pomar seco com galhos baixos que prendem mochilas.
    Trabalhadores da lavoura correm e se misturam à luta.
    Ponte de tábuas sobre o canal aguenta um de cada vez.
  `),
  'Oásis Perfeitos': lines(`
    Água limpa demais: um sistema antigo ainda regula o clima.
    Tabu local: os moradores não chegam perto.
    Névoa leve pela manhã cobre o chão.
    Temperatura estável demais: nunca muda, mesmo sob o sol.
    Aspersores antigos ligam sem aviso e molham todo o campo.
    Grama perfeitamente aparada, sem que ninguém cuide dela.
    Colmeia de Mirage Wasp no alto das copas.
    Feromônio doce no ar confunde o senso de direção.
    Lago raso e transparente: quem entra fica exposto de todos os lados.
    Sila-Weavers estenderam teias entre os troncos.
    Pedras lisas dispostas em círculo, marca de um tabu antigo.
    Oferendas antigas na beira d’água: alguém ainda vem aqui.
    Canais de pedra levam água em linhas retas demais para serem naturais.
    Painel oculto sob o musgo reage quando alguém pisa perto.
    Sombra densa das copas: boa cobertura, visão ruim.
    Cistern-Tortoises descansam à beira d’água e bloqueiam a passagem.
    Uma linha de luz fraca marca o limite do microclima; atravessar dá arrepio.
    Frutos caídos atraem insetos grandes ao entardecer.
    Silêncio súbito: todos os insetos param ao mesmo tempo.
    Uma trilha de pegadas chega ao lago e nenhuma volta.
  `),
  'Cânions e Ruínas Climáticas': lines(`
    Paredões com colmeias: barulho atrai atenção.
    Ruínas servem de cobertura e de emboscada.
    Passagem estreita: só dois lado a lado.
    O eco devolve cada grito várias vezes: difícil saber de onde vem o som.
    Pedras soltas no alto: um empurrão derruba tudo sobre quem está embaixo.
    Beiral estreito a 12 m de altura, única rota para o outro lado.
    Colunas de uma estação climática caídas formam uma ponte instável.
    Sombra o dia inteiro no fundo: frio e úmido.
    Sky-Hookers observam do alto e descem sobre quem carrega carga.
    Escada antiga entalhada na rocha, faltando degraus.
    Vento canalizado desvia projéteis.
    Fendas largas o bastante para uma Razor-Centipede.
    Rochas polidas pelo vento, escorregadias (Athletics CD 14 para subir).
    Antena caída atravessa o cânion e ainda faz ruído.
    Enxurrada antiga deixou troncos e entulho no leito seco.
    Duh-Ants abriram galerias que cruzam a parede.
    Sala de máquinas exposta por um desabamento, com passagem para o outro lado.
    Ponte de cordas de junco, gasta pelo sol.
    Inscrições antigas cobrem a parede; alguém marcou rotas por cima.
    Curva fechada: ninguém vê o que vem até estar a 6 m.
  `),
  'Submundo de Aquíferos': lines(`
    Escuro total fora da luz das lanternas.
    Rio subterrâneo com correnteza (Athletics CD 15).
    Glow-mussels apagados indicam água contaminada.
    Teto baixo: criaturas grandes se movem com dificuldade.
    Água até a cintura: terreno difícil e itens molhados.
    Silt-Crabs cobrem as margens e abrem caminho a cada passo.
    Fungos luminosos dão penumbra a cada 6 m.
    Fungus-Bats levantam voo em massa à primeira luz forte.
    Galeria alagada: só passa quem prender o fôlego.
    Goteira constante abafa passos.
    Laje escorregadia de limo (Acrobatics CD 13 para correr).
    Eco longo: um grito se ouve a centenas de metros.
    Bolsa de ar viciado perto do chão: tochas apagam.
    Um duto antigo de aqueduto atravessa a caverna.
    Fazenda de fungo abandonada, com prateleiras de pedra.
    Blind-Eels se agitam: há toxina na água ou algo maior vindo.
    Mud-Leeches na poça rasa: febre de lodo em quem ficar muito tempo.
    Queda d’água encobre qualquer ruído a 9 m.
    Ponte natural de pedra sobre um poço sem fundo aparente.
    O nível da água sobe devagar enquanto o combate dura.
  `),
  'Zonas Bloom do Seed': lines(`
    Esporos no ar: Fortitude CD 12 ou enjoado por 1 rodada.
    Plantas que se movem quando ninguém olha.
    Chão de micélio que amortece passos (furtividade fácil, para ambos os lados).
    Raízes sobem do chão e prendem quem ficar parado.
    Pólen cor de ferrugem gruda nas lentes e nos visores.
    Flores se viram para quem faz barulho.
    Galhos cobertos de bolhas que estouram ao toque.
    Quimera morta coberta de brotos, ainda se contorcendo.
    Cheiro doce que dá sono: Will CD 12 para manter a atenção.
    Bolsões de esporos explodem sob os pés.
    Trepadeiras arrastam devagar o que for deixado no chão.
    Clareira sem nenhum inseto: até a praga evita este ponto.
    Seiva ácida mancha armaduras e corrói couro.
    Caules ocos assobiam com o vento e imitam vozes.
    Folhas largas escondem covas cheias de líquido digestivo.
    Esqueleto de Krupp tomado por fungos serve de cobertura.
    Luz filtrada em verde confunde cores e sinais.
    Insetos de comportamento estranho seguem o grupo em fila.
    Um poço transbordou de micélio branco.
    Brotos crescem à vista de todos: a partir da 3ª rodada o terreno fica difícil.
  `),
  'Instalação SEED': lines(`
    Corredores com luz de emergência piscando.
    Tanques de cultivo, alguns ainda ocupados.
    Portas automáticas que fecham sozinhas.
    Piso de grade: o que cair por ela some no escuro.
    Alarme sem som: apenas luzes vermelhas girando.
    Elevador de carga parado entre dois andares.
    Câmara de esterilização solta um jato quente a cada 1d4 rodadas.
    Líquido nutritivo cobre o chão: escorregadio.
    Terminais ainda ativos mostram dados que ninguém pediu.
    Drones de limpeza continuam trabalhando e atrapalham o caminho.
    Parede de vidro reforçado separa duas metades da sala.
    Ar filtrado e frio; respirar aqui deixa gosto de metal.
    Divisórias móveis fecham a sala em duas a cada poucos minutos.
    Cabos soltos dão choque em quem pisar no chão molhado.
    Placas de aviso em escrita antiga cobrem as paredes.
    Estantes de amostras tombadas, vidro por toda parte.
    Escotilha no teto leva a dutos de manutenção apertados.
    Sala de observação com janela para um tanque enorme.
    O sistema de ventilação faz um som parecido com respiração.
    Porta pesada com tranca manual, emperrada pela metade.
  `),
  'Zonas Eldritch Corrompidas': lines(`
    Silêncio anormal: nenhum animal por perto.
    Estruturas que parecem vivas e "observam".
    Bússolas e rotas falham.
    Sombras apontam na direção errada.
    As distâncias mudam: 9 m parecem 15 ao andar de volta.
    Som de passos que não corresponde a ninguém do grupo.
    Paredes de rocha pulsam de leve, como respiração.
    Padrões no chão se repetem, perfeitos demais.
    Cheiro de sangue sem fonte nenhuma.
    Relógios e cronômetros discordam entre si.
    Água corre morro acima num fio fino.
    Ossos arrumados em espiral marcam o centro do lugar.
    Quem olha muito tempo para o horizonte perde a noção do tempo.
    Uma voz conhecida chama o nome de alguém do grupo.
    Insetos mortos cobrem o chão, todos virados para o mesmo lado.
    Frio súbito: a respiração forma fumaça sob o sol.
    Luz sem fonte deixa tudo sem sombra.
    Rochas com formato de rosto, todas olhando para o grupo.
    Ao recuar, o grupo volta ao mesmo ponto uma vez.
    Zumbido grave que se sente nos dentes.
  `),
  'Rota de caravana': lines(`
    Caravana em fila: proteger os Krupp é parte do combate.
    Carga espalhada serve de cobertura.
    Poeira levantada pelo combate reduz a visão.
    Marcos de rota a cada quilômetro ajudam a não se perder.
    Krupp em pânico atropela quem estiver no caminho.
    Arreios emaranhados prendem dois animais no meio da trilha.
    Sulcos fundos da estrada: terreno difícil fora do centro.
    Barris de água rompidos deixam o chão liso.
    Carroça tombada dá cobertura total.
    Passageiros gritam e correm para todos os lados.
    Fardos de seda pegam fogo com facilidade.
    Curva de estrada entre dois taludes: ponto clássico de emboscada.
    Posto de água a 200 m: lá há abrigo, se alguém chegar.
    O condutor tenta proteger a carga em vez de si.
    Fogueira de acampamento ainda acesa, com gente dormindo.
    O Krupp líder recusa andar; a fila inteira para.
    Ponte estreita obriga a caravana a passar um a um.
    Trecho de cascalho solto: Krupp carregados escorregam.
    Placa de aviso da Guilda, riscada, sobre perigos na rota.
    Carga de resina-vela vazando: uma faísca e tudo queima.
  `),
};

export const WEATHER = lines(`
  Céu amarelado e limpo, calor forte.
  Vento constante carregando areia fina.
  Tempestade de areia se aproximando (1d4 horas).
  Fim de tarde: sombras longas, temperatura caindo.
  Noite fria e sem lua; só as estrelas.
  Calor parado e silêncio.
    Manhã fria com névoa rala nas baixadas.
    Rajadas fortes a cada poucos minutos, areia nos olhos.
    Neblina de poeira alaranjada: visão reduzida a 30 m.
    Sol a pino, sem sombra, ar tremendo sobre o chão.
    Chuva rara e breve: o deserto cheira a terra e tudo corre para a água.
    Trovoada seca no horizonte, sem uma gota.
    Madrugada gelada, respiração formando fumaça.
    Céu encoberto por poeira alta, luz fraca o dia inteiro.
    O vento morre de repente depois de horas soprando.
    Redemoinhos de poeira cruzam o campo.
    Amanhecer vermelho, ar parado e frio.
    Poeira fina em suspensão, tosse depois de qualquer esforço.
    Entardecer rápido: escurece em minutos.
    Noite clara de estrelas, frio que racha a pele.
`);

export const REASONS = lines(`
  caçando, estão famintos
  defendendo um ninho próximo
  foram expulsos do território por algo maior
  seguem o cheiro de uma carga de carne de Krupp
  atraídos por luz ou barulho do grupo
  feridos e acuados
  migrando e cruzando a rota por acaso
  protegendo uma carcaça recente
    fugindo de uma tempestade que se aproxima
    disputando território com outro grupo
    famintos depois de uma seca longa
    seguindo uma trilha de sangue de outro combate
    atraídos pela água que o grupo carrega
    guardando ovos prestes a eclodir
    alterados por esporos, agem sem lógica
    acostumados a atacar caravanas nesta rota
    voltando de uma caçada noturna
    perturbados por vibrações no solo
    rondando os restos de um acampamento abandonado
    soltos de propósito por alguém que não quer o grupo aqui
`);

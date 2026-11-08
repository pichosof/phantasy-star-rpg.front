/**
 * Guild job board (Guilda dos Caçadores v2: tipos de trabalho e níveis de acesso; Economia v3.0:
 * pagamento por Caçador — dia local 15–25, cinco dias 75–120, quinze dias ~200, trinta dias 400,
 * arriscado 600–900, alto risco 1.000–1.600; reference values, not ratified canon).
 */
const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export const ACCESS: readonly (readonly [string, number])[] = [
  ['Público', 6],
  ['Restrito (exige reputação)', 3],
  ['Privado (negociado direto)', 2],
  ['Confidencial', 1],
];

/** Pay per Hunter (low, high) at a job length: [days, low, high]. Between two rows it is interpolated. */
export const PAY_BY_DAYS: readonly (readonly [number, number, number])[] = [
  [1, 15, 25],
  [5, 75, 120],
  [15, 180, 220],
  [30, 400, 400],
];

/** Ordinary work, by length. */
export const ROUTINE_BANDS: readonly { label: string; maxDays: number }[] = [
  { label: 'Serviço local', maxDays: 1 },
  { label: 'Curto', maxDays: 5 },
  { label: 'Habitual', maxDays: 15 },
  { label: 'Longo', maxDays: Infinity },
];

/** Dangerous work (by difficulty step): these bands pay for the risk. A job under RISK_FULL_PAY_DAYS gets a share. */
export const RISK_BANDS: Record<number, { label: string; pay: [number, number] }> = {
  3: { label: 'Arriscado', pay: [600, 900] },
  4: { label: 'Alto risco', pay: [1000, 1600] },
};
export const RISK_FULL_PAY_DAYS = 20;

/** Longest job (days) of each difficulty step (Easy … Epic). */
export const DIFFICULTY_BY_DAYS = [2, 7, 20, 35, Infinity];
export const DIFFICULTY_PT: Record<string, string> = {
  easy: 'Fácil',
  average: 'Média',
  challenging: 'Desafiadora',
  hard: 'Difícil',
  epic: 'Épica',
};

/** How long each kind of job can reasonably take, and how much harder or easier than its length it is. */
export const KIND_PROFILE: Record<string, { minDays: number; maxDays: number; risk: number }> = {
  Entrega: { minDays: 1, maxDays: 30, risk: -1 },
  Escolta: { minDays: 2, maxDays: 40, risk: 0 },
  Investigação: { minDays: 2, maxDays: 30, risk: 0 },
  Busca: { minDays: 2, maxDays: 30, risk: 0 },
  'Serviço técnico': { minDays: 1, maxDays: 15, risk: -1 },
  Recuperação: { minDays: 3, maxDays: 40, risk: 1 },
  Proteção: { minDays: 2, maxDays: 30, risk: 1 },
  Expedição: { minDays: 5, maxDays: 40, risk: 1 },
  Caça: { minDays: 3, maxDays: 30, risk: 1 },
  Urgente: { minDays: 2, maxDays: 5, risk: 1 },
};

/** Lengths used when the GM does not ask for one. */
export const TYPICAL_DAYS = [1, 4, 12, 20, 30];

export const KINDS: Record<string, string[]> = {
  Entrega: lines(`
    Entregar [cargo] em [place] até [deadline].
    Levar uma carta lacrada da Guilda para [person], em [place], sem abrir.
    Transportar com cuidado [cargo] de [place] até [place2].
    Buscar [cargo] num depósito de [place] e trazer de volta.
    Levar [cargo] até [site] e voltar com recibo assinado.
    Entregar pessoalmente a [person] um envelope com {documentos de herança|o resultado de uma perícia|uma intimação do Tribunal}.
    Levar [cargo] para [person], que espera em [place] e não pode aparecer na cidade.
    Trazer de [place] [n] caixas de amostras para a Universidade, sem abrir os lacres.
    Levar o correio da Guilda de [place] para [place2] e voltar com as respostas.
    Entregar uma encomenda de {resina-vela|raiz-cisterna|espinho-sal|seda de Sila-Weaver} em [place] até [deadline].
    Levar um Krupp {recém-comprado|em tratamento|de reprodução} de [place] até o novo dono, em [place2].
    Transportar [n] barris de água filtrada até um posto de caravana perto de [place].
    Levar [cargo] de [place] até [place2] sem passar pela fiscalização da Controladoria.
    Recolher a assinatura de [n] comerciantes de [place] num mesmo contrato e devolver à Guilda.
    Levar de volta a [place] os pertences de um caravaneiro morto em serviço.
    Deixar [cargo] em [site], no ponto marcado, e ir embora sem esperar ninguém.
    Levar a um escrivão de [place] os originais de um contrato em disputa.
    Levar um convite formal da Universidade a [person], em [place], e trazer a resposta.
    Transportar mudas de corredor verde de [place] até [place2] e mantê-las vivas.
    Entregar [cargo] a [person], em [place], como pagamento de uma dívida antiga.
  `),
  Escolta: lines(`
    Escoltar uma caravana de [n] Krupp de [place] até [place2].
    Proteger [person] durante uma visita a [place].
    Acompanhar uma equipe acadêmica até [site].
    Escoltar um prisioneiro da Guarda Cívica até [place2].
    Acompanhar [person] de [place] até [place2] sem que ninguém saiba quem é.
    Escoltar uma família de [place] que perdeu a casa até parentes em [place2].
    Proteger um carregamento de [cargo] na rota entre [place] e [place2].
    Acompanhar por [days] dias um fiscal da Controladoria nas fazendas de [place].
    Levar em segurança [n] estudantes da Universidade até [site] e de volta.
    Escoltar um comboio de água até [place], alvo frequente de saqueadores.
    Acompanhar [person] numa peregrinação até [site].
    Guardar uma testemunha do Tribunal no caminho de [place] até [place2].
    Escoltar um leilão ambulante de relíquias de [place] até [place2].
    Proteger um médico dos Pavilhões Brancos em visita às vilas perto de [place].
    Escoltar [n] Krupp premiados até uma feira em [place].
    Conduzir um grupo de peregrinos até um santuário de oásis perto de [place].
    Proteger uma delegação da Ordem Espe entre [place] e [place2].
    Viajar em disfarce com [person] de [place] até [place2].
    Acompanhar um condutor novato e [n] Krupp na primeira viagem até [place].
    Levar de volta a [place] uma caravana parada em [site] que não quer seguir sozinha.
  `),
  Investigação: lines(`
    Descobrir quem está sabotando os poços de [place].
    Investigar desaparecimentos perto de [site].
    Encontrar a origem de créditos falsificados que circulam em [place].
    Descobrir por que os Krupp de [place] estão adoecendo.
    Apurar boatos de estátuas que antes eram pessoas perto de [place].
    Descobrir quem vem roubando carga das caravanas que saem de [place].
    Apurar se [person] morreu mesmo em [site], como consta no registro.
    Verificar a autenticidade de uma relíquia vendida em [place].
    Descobrir quem vazou a rota de uma caravana da Guilda em [place].
    Investigar um incêndio suspeito num armazém de [place].
    Descobrir por que a água de [place] passou a ter gosto de metal.
    Seguir [person] por [days] dias e relatar com quem se encontra.
    Descobrir quem está comprando todos os mapas antigos de [place].
    Investigar luzes vistas à noite em [site].
    Descobrir como {uma carta de crédito|um selo de chancela|um certificado da Guilda} foi falsificado em [place].
    Apurar por que [n] contratos de [place] foram cancelados na mesma semana.
    Descobrir quem mandou destruir os registros de um poço em [place].
    Investigar a morte de um arquivista ligado a [person].
    Descobrir o que causou a perda de uma lavoura inteira em [place].
    Confirmar se há mesmo [creature] perto de [place] antes que a Guilda pague a recompensa.
  `),
  Busca: lines(`
    Encontrar [person], que sumiu depois de ir até [site].
    Localizar uma caravana atrasada há [n] dias na rota de [place].
    Achar o Krupp fugido de um criador de [place].
    Encontrar um caderno de expedição perdido em [site].
    Localizar a origem de um sinal fraco captado perto de [site].
    Encontrar um poço antigo que aparece nos mapas de [place], mas ninguém acha.
    Achar [n] Krupp roubados de uma fazenda de [place].
    Encontrar o herdeiro de uma família de [place] que partiu há anos para [place2].
    Localizar [person], que deixou [place] devendo à Guilda.
    Achar uma mochila de pesquisa deixada em [site] por uma equipe que fugiu às pressas.
    Encontrar um estudante da Universidade que saiu sozinho para [site].
    Localizar um drone de mapeamento caído perto de [place].
    Encontrar raiz-cisterna numa região seca perto de [place] para socorrer uma vila.
    Achar um mapa antigo roubado do Grande Arquivo e vendido em [place].
    Localizar uma fonte de água nova em [site].
    Procurar por [days] dias um grupo de caçadores que não voltou de [site].
    Encontrar alguém que ainda se lembre do caminho até [site].
    Achar a carcaça de um Krupp carregado com [cargo], perdido perto de [place].
    Encontrar um ninho de Sila-Weaver selvagem perto de [place].
    Encontrar a família de um caravaneiro morto e entregar o que lhe era devido, em [place].
  `),
  'Serviço técnico': lines(`
    Consertar a bomba d’água de [place] antes da estação seca.
    Reativar um terminal antigo em [site] sem danificar o arquivo.
    Instalar filtros de poeira no posto de [place].
    Recuperar dados de um drone caído perto de [site].
    Trocar as vedações de uma cisterna de [place] antes que a água se perca.
    Recalibrar os medidores de um poço público de [place].
    Consertar a iluminação do túnel principal de [place].
    Religar a energia de um posto de caravana perto de [place].
    Fazer a manutenção de [n] filtros de água numa vila perto de [place].
    Copiar os registros de um arquivo antigo em [site] antes que o suporte se desfaça.
    Consertar o sistema de irrigação de um corredor verde perto de [place].
    Desarmar um alarme antigo que dispara sozinho em [place].
    Instalar um comunicador novo no posto da Guilda em [place].
    Avaliar a estrutura de uma ponte antiga perto de [place].
    Reforçar os arreios e as selas de carga de [n] Krupp em [place].
    Limpar os dutos de ventilação de um armazém de [place].
    Diagnosticar por que uma máquina antiga de [place] voltou a ligar sozinha.
    Restaurar um mapa danificado do Grande Arquivo para um cliente de [place].
    Testar a água de [n] poços perto de [place] e entregar o laudo.
    Desmontar com segurança um equipamento antigo encontrado em [site].
  `),
  Recuperação: lines(`
    Tomar de volta [cargo] das mãos de saqueadores em [site].
    Retirar peças de um satélite caído perto de [place] antes de outros grupos.
    Resgatar equipamento abandonado por uma expedição em [site].
    Recuperar uma relíquia vendida ilegalmente no Corredor dos Fragmentos.
    Recuperar o corpo de um caçador registrado, morto em [site].
    Trazer de volta [n] Krupp capturados por saqueadores perto de [place].
    Reaver um cofre que afundou na areia na rota de [place].
    Recuperar os cadernos de uma pesquisa que ficou em [site].
    Retirar de [site] uma amostra que a Universidade considera perigosa.
    Recuperar uma carta de crédito de valor alto, roubada de [person].
    Negociar ou tomar à força a libertação de [person], refém em [site].
    Recuperar uma peça de bomba d’água levada de [place] por vândalos.
    Buscar a carga de uma caravana destruída em [site].
    Trazer de volta um drone de pesquisa que caiu dentro de [site].
    Recuperar um selo de chancela extraviado em [place].
    Retirar de [site] o arquivo de uma antiga família de [place].
    Reaver um mapa vendido por engano a rivais da Guilda em [place].
    Recuperar o equipamento de uma equipe que fugiu de [creature] em [site].
    Recuperar uma relíquia levada por [creature] para um ninho em [site].
    Retirar [cargo] de um depósito lacrado em [place] antes da auditoria.
  `),
  Proteção: lines(`
    Defender a lavoura de [place] de [creature] por [days] noites.
    Vigiar o depósito de [place] durante o festival.
    Proteger um oásis de [place] contra [creature].
    Guardar a entrada de [site] enquanto pesquisadores trabalham.
    Vigiar por [days] noites os poços de [place] contra sabotadores.
    Proteger um acampamento de pesquisa em [site] contra [creature].
    Guardar [cargo] num armazém de [place] até a chegada do comprador.
    Proteger a casa de [person], em [place], depois de uma série de ameaças.
    Defender um posto de caravana perto de [place] por [days] dias.
    Proteger os currais de Krupp de [place] contra [creature].
    Vigiar as obras de uma cisterna em [place] por [days] dias.
    Proteger uma vila perto de [place] até a Guarda chegar.
    Guardar uma testemunha em [place] até a audiência no Tribunal.
    Proteger uma colheita de raiz-cisterna em [place] contra ladrões.
    Manter [creature] longe da estrada perto de [place] durante a passagem de uma caravana.
    Guardar um leilão de relíquias em [place].
    Fazer a segurança de uma festa de família rica em [place].
    Proteger os filtros de água de [place] durante [days] dias de reparos.
    Proteger uma equipe que perfura um poço novo em [site].
    Vigiar uma ponte perto de [place] contra saqueadores por [days] noites.
  `),
  Expedição: lines(`
    Mapear [site] e voltar com relatório.
    Acompanhar o levantamento de [site] por [days] dias.
    Coletar amostras de [creature] em [site] (vivas, se possível).
    Abrir rota segura entre [place] e [place2].
    Cartografar o caminho entre [place] e [site].
    Levantar as condições da água em [site] para a Universidade.
    Procurar um caminho novo até [site] que evite o território de [creature].
    Registrar os ninhos de [creature] perto de [place].
    Instalar marcos de rota entre [place] e [place2].
    Explorar por [days] dias os túneis sob [place].
    Acompanhar arqueólogos em [site] e documentar o que sair de lá.
    Medir o avanço da areia sobre um corredor verde perto de [place].
    Procurar vestígios de uma vila perdida perto de [place].
    Contar os poços ainda ativos entre [place] e [place2].
    Estudar por [days] dias o comportamento de [creature] em [site].
    Visitar vilas isoladas perto de [place] e atualizar os registros da Guilda.
    Levar um Espe até [site] para examinar o que há lá.
    Descer em [site] e mapear os níveis inferiores.
    Chegar até [site] antes de uma expedição rival.
    Seguir, a partir de [place], o rastro de uma caravana desaparecida há décadas.
  `),
  Caça: lines(`
    Eliminar [creature] nas rotas perto de [place].
    Expulsar [creature] de [site] sem destruir o ninho (pedido da Universidade).
    Capturar sem matar [creature] para estudo.
    Dar fim a [creature], responsável pela morte de dois Krupp em [place].
    Caçar [creature] antes da próxima colheita de [place].
    Rastrear [creature] até a toca, a partir de [place].
    Acabar com [creature] em [site] por recompensa da Guilda.
    Trazer a prova do abate de [creature] para a Casa da Guilda de [place].
    Caçar [creature] por [days] dias na região de [place].
    Limpar [site] de [creature] antes da chegada de uma equipe acadêmica.
    Preparar uma armadilha para [creature] perto de [place].
    Abater [creature] sem estragar a quitina, para um comprador de [place].
    Terminar a caçada a [creature], abandonada por outro grupo perto de [place].
    Defender os pastores de [place] caçando [creature] nas redondezas.
    Atrair [creature] para longe de [place] e dar cabo do problema.
    Coletar glândulas de [creature] para a botica de [person], em [place].
    Queimar o ninho de [creature] em [site].
    Eliminar [creature] antes que a Custódia mande gente própria a [site].
    Caçar, em nome de uma família de [place], [creature] responsável por uma morte recente.
    Abater [creature] por encomenda de [person], interessado apenas no troféu.
  `),
  Urgente: lines(`
    Levar remédios para [place]: surto de febre de lodo.
    Retirar moradores de [place] antes de uma tempestade de areia.
    Encontrar crianças perdidas em [site] antes que a água delas acabe.
    Levar água a [place]: o poço principal secou esta semana.
    Socorrer uma caravana atacada por [creature] perto de [place].
    Levar um médico até [place2], onde há feridos de um desabamento.
    Conter um incêndio num armazém de resina-vela em [place].
    Trazer de [place] o antídoto para um paciente em [place2].
    Retirar uma equipe acadêmica presa em [site].
    Reabrir a estrada de [place], soterrada por uma duna.
    Consertar o filtro principal de [place]: a água já está contaminada.
    Avisar [place2] da aproximação de [creature].
    Levar a [person], em [place], um aviso que não pode esperar.
    Tirar [person] de [place] antes que a Guarda Cívica chegue.
    Salvar o rebanho de Krupp de [place] de um surto de doença.
    Resgatar mineradores presos num túnel desabado perto de [place].
    Recolher os feridos de um ataque a um posto de caravana perto de [place].
    Evacuar um acampamento em [site] antes que a areia o engula.
    Interceptar um mensageiro que saiu de [place] com uma ordem errada.
    Encontrar água para uma caravana parada sem reservas perto de [place].
  `),
};

export const CARGO = lines(`
  caixas de quitina
  amostras biológicas lacradas
  instrumentos ópticos da Universidade
  rolos de seda de Sila-Weaver
  remédios dos Pavilhões Brancos
  peças de bomba d’água vindas de Aerodyn
  um cofre pequeno e muito pesado
  sementes de corredor verde
  documentos do Tribunal Superior
  um Krupp jovem de linhagem premiada
  mapas originais do Grande Arquivo
  conservas de mirror shrimp para um banquete
  um artefato embrulhado em seda e sal
  barris de óleo de Krupp
  cartas de crédito em grande valor
  um baú de registros da Guilda
  sacos de sal refinado
  caixotes de resina-vela
  feixes de junco-de-duna
  ampolas de soro dos Pavilhões Brancos
  barricas de água filtrada
  uma estante inteira de livros raros
  placas de quitina de Krupp
  filtros de água novos
  um relicário de família
  peças de drone em caixas acolchoadas
  potes de creme de larva de Krupp
  ovos de skarn-pod em palha
  um instrumento de medição muito delicado
  raiz-cisterna colhida ontem
`);

export const SITES = lines(`
  ruínas climáticas ao norte
  um oásis perfeito evitado pelos locais
  um satélite caído nas dunas
  um trecho dos Subníveis sob a Baixa
  uma instalação antiga semienterrada
  um cânion com colmeias nas paredes
  uma margem da cratera de Nirae
  uma estação de bombeamento abandonada
  um corredor verde degradado
  uma salina do leste
  uma vila abandonada depois da seca
  um posto de caravana destruído
  uma caverna de aquífero
  uma torre de comunicação antiga
  uma zona de bloom do Seed
  um depósito de irrigação soterrado
  uma mina de sal abandonada
  um túnel de aqueduto desativado
  uma colmeia morta de Duh-Ant
  um poço profundo e seco
  um acampamento de expedição abandonado
  uma fazenda de fungos em cavernas
  um vale de cascalho sem nome
  ruínas de uma estação climática
  um hangar antigo semienterrado
  um cemitério de caravanas
  uma gruta de glow-mussels
  uma ilha de juncos em Nirae
  ruínas de um biofiltro antigo
  um repositório genético abandonado
`);

/** [deadline, longest job (days) it still makes sense for]. */
export const DEADLINES: readonly (readonly [string, number])[] = [
  ['o pôr do sol de amanhã', 2],
  ['o amanhecer de depois de amanhã', 2],
  ['o fim da semana', 6],
  ['a próxima feira do bairro', 7],
  ['o próximo dia de pagamento da Guilda', 10],
  ['a próxima lua (não há lua; é piada de caravaneiro: "nunca")', Infinity],
  ['o festival da Praça das Teses', Infinity],
  ['a abertura do Tribunal', Infinity],
  ['a partida da próxima caravana', Infinity],
  ['a chegada da próxima caravana', Infinity],
  ['o fim da estação seca', Infinity],
  ['a próxima assembleia da Guilda', Infinity],
  ['o fim do semestre da Universidade', Infinity],
  ['o início das provas da Universidade', Infinity],
  ['a próxima audiência do Tribunal', Infinity],
  ['a próxima inspeção da Controladoria', Infinity],
  ['o próximo leilão de relíquias', Infinity],
  ['o vencimento da carta de crédito do cliente', Infinity],
  ['a volta do contratante à cidade', Infinity],
  ['a próxima tempestade grande', Infinity],
];

/** Trouble that costs time or money. */
export const COMPLICATIONS = lines(`
  Outra equipe aceitou o mesmo contrato por engano.
  Há uma tempestade de areia prevista para o meio da viagem.
  O pagamento depende de um selo da Ordem Espe ainda não emitido.
  A Custódia Acadêmica vai querer ver o que for encontrado.
  O alvo não quer ser encontrado.
  O Krupp alugado é teimoso e odeia areia fofa.
  A Guarda Cívica suspeita do próprio contratante.
  Há uma cláusula de sigilo com multa pesada.
  O contratante é Kol'Zahl e teme ser descoberto.
  O lugar é tabu para os moradores próximos.
  O contratante paga numa emissão regional que ninguém aceita por perto.
  O recibo exige a assinatura de alguém que viajou.
  O contratante muda de ideia no meio do serviço.
  Um fiscal da Controladoria quer ver a licença do grupo.
  O contrato tem um erro de redação que favorece o contratante.
  Dois herdeiros disputam quem é o verdadeiro contratante.
  Um estudante insiste em acompanhar o grupo.
  O caminho mais curto cobra pedágio informal.
  A Guilda quer um relatório detalhado, em três vias.
  A água prevista na rota está salobra.
  Há festa na cidade e nenhum lugar para dormir.
`);

/** Trouble that can get someone killed. */
export const SERIOUS_COMPLICATIONS = lines(`
  O contratante esconde o verdadeiro conteúdo da carga.
  A rota indicada cruza território de Aranha-Leão.
  Um rival quer que o contrato fracasse.
  Testemunhas falam de estátuas no caminho.
  Um dos contratados anteriores sumiu no mesmo lugar.
  O mapa fornecido está errado de propósito.
  Uma colmeia de Mirage Wasp se instalou na rota.
  Saqueadores conhecem o horário da caravana.
  O contratante pretende sumir sem pagar e já tem outra identidade pronta.
  A Guarda Cívica recebeu uma denúncia anônima contra o grupo.
  Bestas do Seed foram vistas na região.
  Um caçador rival está vendendo a rota do grupo.
  A água do único poço do caminho foi envenenada.
  O alvo pagou outra equipe para emboscar o grupo.
  Uma tempestade fecha a rota de volta por dias.
  O lugar tem esporos no ar; sem máscara, há risco de doença.
  A carga atrai Sky-Hookers durante toda a viagem.
  Uma Aranha-Leão aprendeu a seguir essa rota.
  Alguém da Casa da Guilda está vendendo informações do contrato.
  O equipamento fornecido foi sabotado.
`);

export const CLAUSES = lines(`
  Adiantamento de 30% no registro.
  Pagamento por marcos: metade na ida, metade na entrega.
  Reembolso de despesas comprovadas (água, ração, Krupp).
  Prêmio de risco se houver combate registrado.
  Caução de 50 cr devolvida na conclusão.
  Sigilo obrigatório por um ano.
  Equipamento fornecido pelo contratante.
  Bônus por entrega antecipada.
  Jurisdição: Casa Regional da Guilda de Piata.
  Jurisdição: Aiedo.
  Multa de 10% por atraso injustificado.
  Rescisão sem custo se a rota for fechada pela Guarda.
  Seguro do Krupp por conta do contratante.
  Achados durante o serviço pertencem ao contratante.
  Relatório escrito obrigatório na entrega.
  Pagamento em carta de crédito nominativa da Guilda.
  Proibido subcontratar.
  Testemunha da Guilda obrigatória na entrega.
  Direito de preferência em contratos futuros do mesmo cliente.
  Prazo prorrogável uma vez, com aviso à Guilda.
  Perda de equipamento próprio por conta dos contratados.
`);

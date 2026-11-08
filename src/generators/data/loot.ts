/** Where loot turns up: flavour of each kind of site and which item access levels it holds. */
import type { GmItem, LootSite } from '@app/api/items.api';

const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export const LOOT_SITES: Record<
  LootSite,
  {
    title: string;
    spots: string[];
    conditions: string[];
    hazards: string[];
    access: Partial<Record<GmItem['access'], number>>;
  }
> = {
  seed: {
    title: 'Instalação da Era das Maravilhas',
    spots: lines(`
      num armário de manutenção lacrado há séculos
      em cápsulas de estase de uma enfermaria esquecida
      num depósito de segurança com a porta emperrada
      junto aos restos de um posto de controle do sistema
      numa bancada de laboratório coberta de pó fino
      dentro de um cofre de amostras com a tranca travada
      numa sala de servidores ainda morna
      sob uma bancada tombada na sala de análise
      em gavetas etiquetadas numa escrita antiga
      num carrinho de manutenção esquecido no corredor
      no vestiário dos técnicos, em armários numerados
      dentro de uma câmara de descontaminação
      numa prateleira de reposição atrás de uma grade
      no compartimento oculto de um painel de controle
      junto ao corpo ressecado de um técnico antigo
      num tanque de cultivo drenado
      numa sala de reuniões com a mesa posta para ninguém
      num duto de carga parado entre dois andares
      num almoxarifado com o inventário ainda em dia
      no fundo de uma caixa de ferramentas lacrada
    `),
    conditions: lines(`
      funcional
      inerte, sem energia
      danificado (broken)
      selado em estase
      incompleto
      em caixa original lacrada
      pede energia externa
      travado por software antigo
      sujo, mas funcional
      com peça faltando
      funciona por poucos minutos
      em modo de segurança
      com lacre rompido
      corroído nos contatos
      com etiqueta de recolhimento
      mal calibrado
      reiniciando sem parar
      como novo
      com marca de uso pesado
      sem manual nem interface legível
    `),
    hazards: lines(`
      Sistemas de defesa ainda respondem a movimento.
      O ar é rarefeito; filtros recomendados.
      Uma porta de contenção fecha atrás do grupo.
      Energia residual instável: tocar o painel errado dispara alarme.
      Um drone de segurança retoma a ronda quando a luz acende.
      Gás de extinção é liberado se houver fogo.
      As luzes apagam em sequência, vindo na direção do grupo.
      O piso é uma grade frouxa sobre um poço de serviço.
      Um tanque rachado vaza líquido corrosivo.
      A sala ao lado responde a qualquer ruído com batidas.
      Um terminal pede uma senha e conta as tentativas.
      Os filtros do lugar falham e sobe um cheiro adocicado.
      A porta só abre de novo depois de um ciclo de 10 minutos.
      Amostras quebradas deixam esporos no ar.
      O sistema considera o grupo uma contaminação.
      Cabos energizados caem do teto ao mexer na prateleira.
      Alguém chegou antes e deixou uma armadilha improvisada.
      Uma sirene antiga atrai o que vive nos andares de baixo.
      A gravação de um técnico avisa para não tocar em nada.
      O elevador de carga desce sozinho com o que estiver em cima.
    `),
    access: { relic: 4, institutional: 3, none: 1, order: 0.5 },
  },
  orbital: {
    title: 'Satélite orbital esquecido',
    spots: lines(`
      num compartimento de carga sem gravidade
      num módulo de habitação despressurizado
      presos a um rack de manutenção externo
      num cofre de emergência ao lado das cápsulas de fuga
      atrás de um painel solto do corredor de acesso
      numa estufa orbital seca
      num armário de trajes, entre capacetes rachados
      numa câmara de observação de vidro fosco
      no compartimento de ferramentas do braço robótico
      num laboratório de microgravidade
      atrás de uma divisória amassada por impacto
      num contêiner preso por redes
      dentro de uma cápsula de fuga que nunca partiu
      no dormitório da tripulação, flutuando entre objetos pessoais
      numa sala de comunicação às escuras
      no porão de baterias
      num módulo de amostras de solo planetário
      no duto de manutenção do anel central
      numa bancada presa com magnetos
      num cofre da sala do comandante
    `),
    conditions: lines(`
      funcional
      congelado, funciona após aquecer
      danificado por radiação
      sem carga
      intacto
      coberto de gelo
      desgastado pelo vácuo
      com a bateria esgotada
      vedado a vácuo
      com micrometeorito no invólucro
      preso em modo de economia
      ressecado, precisa de lubrificante
      intacto em embalagem orbital
      com o visor queimado
      oxidado por um vazamento
      deformado pelo calor
      em quarentena automática
      sem conexão com o sistema
      funciona só em baixa gravidade
      descalibrado
    `),
    hazards: lines(`
      Vácuo: sem proteção ambiental, cada rodada conta.
      Detritos em órbita atravessam o casco em intervalos.
      A rotação do satélite muda a gravidade aparente.
      Radiação acima do normal no módulo central.
      O oxigênio do módulo acaba em poucos minutos.
      Um painel solar se solta e varre o casco.
      O casco estala: há pressão demais de um lado.
      Um braço robótico segue uma rotina antiga e agarra o que passa.
      Fluidos congelados viram lâminas no ar.
      A comunicação com a nave some a cada volta do satélite.
      Uma antena emite um pulso que queima eletrônicos desprotegidos.
      Os propulsores de correção ligam sem aviso.
      O alarme de incêndio sela os compartimentos.
      Uma cápsula de fuga dispara se alguém tocar na alavanca.
      Um detrito grande está em rota de colisão; o tempo é curto.
      Bactérias de um experimento antigo ainda vivem nos filtros.
      Os trajes guardados estão com o selo comprometido.
      A órbita decai: o satélite entra na atmosfera em poucas horas.
      Uma escotilha abre para o vazio sem pedir confirmação.
      A energia de emergência só alimenta um módulo por vez.
    `),
    access: { institutional: 4, relic: 2, none: 1, order: 0.5 },
  },
  cave: {
    title: 'Caverna',
    spots: lines(`
      entre os restos de uma expedição perdida
      no ninho de uma criatura, misturado a ossos
      num esconderijo de contrabandistas atrás de uma rocha
      numa mochila presa numa fenda estreita
      num acampamento abandonado às pressas
      sob um monte de pedras colocado de propósito
      numa saliência fora do alcance da água
      ao lado de uma fogueira apagada há anos
      num saco amarrado a uma estalactite
      dentro de uma fenda coberta de fungos
      num baú afundado até a metade na lama
      no fim de uma galeria sem saída
      nas bolsas de um Krupp morto há anos
      sob uma lona apodrecida
      numa gruta lateral cheia de glow-mussels
      num altar improvisado de pedras
      entre as raízes de um fungo gigante
      na toca de um Sand-Mole
      numa cesta de junco pendurada no teto
      junto a marcas de contagem riscadas na parede
    `),
    conditions: lines(`
      gasto
      úmido
      intacto
      roído pela fauna
      funcional
      enferrujado
      coberto de limo
      sujo de lodo
      quebradiço
      mofado
      remendado à mão
      sem uma peça
      marcado por dentes
      amassado
      ressecado
      encharcado
      preso em resina
      com a alça arrebentada
      bem conservado
      bom, mas cheira mal
    `),
    hazards: lines(`
      O dono do ninho volta antes do esperado.
      Teto instável: barulho alto provoca desabamento.
      Esporos no ar; sem máscara, teste contra doença.
      A água do fundo esconde sanguessugas de lodo.
      Bolsa de gás: qualquer chama é perigosa.
      O nível da água sobe depressa.
      Fungus-Bats despertam e cobrem o grupo.
      Uma Razor-Centipede sai de dentro da mochila.
      A passagem de volta é estreita demais para quem leva carga.
      Mud-Leeches infestam o achado; quem pegar, testa contra febre.
      O saque está preso numa armadilha de contrabandistas.
      Os contrabandistas voltam esta noite.
      O chão é uma crosta fina sobre um poço.
      O grupo não é o primeiro: um rival está nos fundos.
      Escuro total se a luz falhar; há fungos tóxicos no caminho.
      Um som de arrasto vem do fundo e para quando o grupo para.
      Silt-Crabs atacam tudo que sangra.
      Um desabamento antigo bloqueia a saída principal.
      Há uma colônia de Duh-Ant logo atrás da parede.
      O achado pertence a uma família que ainda procura por ele.
    `),
    access: { free: 3, order: 2, spot: 1.5, institutional: 0.3 },
  },
  cellar: {
    title: 'Porão antigo de cidade',
    spots: lines(`
      em baús sob uma escada desabada
      atrás de uma parede falsa de tijolos
      num depósito de uma loja fechada há gerações
      entre caixas de um arquivo municipal esquecido
      num cofre doméstico ainda trancado
      sob um alçapão coberto por tapetes velhos
      atrás de prateleiras de conservas vencidas
      num poço seco no fundo do porão
      dentro de um forno de tijolos desativado
      em caixotes com o timbre de uma empresa extinta
      numa sala lacrada durante uma antiga quarentena
      sob o piso de uma adega de cerveja de fungo
      num túnel de ligação com o porão vizinho
      num armário embutido na parede de pedra
      atrás de uma caldeira apagada há décadas
      em malas com etiquetas de viagem de outro século
      numa estante coberta por lençóis
      num esconderijo de tempos difíceis
      entre os pertences de um inquilino que sumiu
      num nicho atrás de um retrato de família
    `),
    conditions: lines(`
      empoeirado, funcional
      velho, precisa de reparo
      intacto
      incompleto
      gasto
      mofado
      roído por ratos
      ressecado pelo tempo
      bem embalado
      manchado de umidade
      com ferrugem leve
      quebrado, mas reparável
      como se guardado ontem
      sem chave
      com o verniz descascando
      torto
      desbotado
      embrulhado em papel velho
      sem uma parte
      restaurável
    `),
    hazards: lines(`
      Ratos de kelp em grande número.
      O dono do imóvel acima não sabia do porão — e vai querer a parte dele.
      Uma fechadura antiga com armadilha simples.
      Infiltração: o piso cede perto da parede norte.
      O teto de madeira está podre e cede.
      Um vazamento de esgoto torna o ar difícil de respirar.
      Alguém vive escondido no porão.
      Escrituras provam que tudo pertence à família vizinha.
      A Guarda Cívica faz ronda justamente nesta rua.
      Uma ninhada de Stone-Roach corre pelas paredes.
      Um aviso antigo de quarentena ainda vale, e alguém cuida disso.
      O túnel dos fundos liga a lugares que a Guarda vigia.
      A porta se fecha com a corrente de ar e tranca por fora.
      A parede falsa sustenta a casa: tirá-la é arriscado.
      Contrabandistas ainda usam o lugar como ponto de troca.
      Mofo preto no ar; sem máscara, tosse por dias.
      Um cofre com tranca que dispara um jato de tinta.
      Um fiscal da Controladoria aparece para vistoriar o imóvel.
      Os vizinhos ouviram o barulho e chamaram alguém.
      Água antiga empoçada esconde febre de lodo.
    `),
    access: { free: 3, order: 2, spot: 2, institutional: 0.5 },
  },
};

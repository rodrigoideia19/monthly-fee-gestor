import type { PresetGroup } from '../data/presets';
import type {
  AppLanguage,
  SubscriptionCategory,
  SubscriptionStatus,
} from '../types/subscription';

export interface Translations {
  // Navegação principal
  appTitle: string;
  tabHome: string;
  tabDebts: string;
  tabSettings: string;
  btnNew: string;

  // Dashboard / Início
  loadingSubscriptions: string;
  monthlyTotal: string;
  unpaidCountBadge: (count: number) => string;
  includesAnnual: (count: number) => string;
  annualEstimated: string;
  remainingThisMonth: string;
  paidThisMonth: string;
  allPaidShort: string;
  toCancelSavingsPrefix: string;
  perMonth: string;
  perYear: string;
  upcoming7DaysBanner: (count: number) => string;
  tabUpcoming: string;
  tabPrevious: string;
  allPaidTitle: string;
  allPaidSub: string;
  viewPrevious: string;
  noPreviousTitle: string;
  noPreviousSub: string;
  spendingByCategory: string;

  // Cartão de subscrição
  markPaid: string;
  undoPaid: string;
  paidNextPrefix: string;
  adjustedFromDay: (day: number) => string;
  deleteAlertTitle: string;
  deleteAlertBody: (name: string) => string;
  cancel: string;
  delete: string;
  save: string;
  saving: string;

  // Empty State
  emptyTitle: string;
  emptySub: string;
  addFirstCta: string;
  loadSamplesCta: string;

  // Formulário Adicionar / Editar
  newSubscription: string;
  editSubscription: string;
  popularServices: string;
  seeAllCount: (count: number) => string;
  customOption: string;
  customPhotoActive: string;
  brandLogoSelected: string;
  customPhotoPromptTitle: string;
  customPhotoBackupHint: string;
  customPhotoPickHint: string;
  addPhoto: string;
  changePhoto: string;
  removePhoto: string;
  loadingPhoto: string;
  serviceNameLabel: string;
  serviceNamePlaceholder: string;
  amountLabel: string;
  billingDayLabel: string;
  equivPerMonth: (formatted: string) => string;
  equivPerYear: (formatted: string) => string;
  shortMonthDayHint: (day: number) => string;
  billingCycleLabel: string;
  cycleMonthly: string;
  cycleAnnual: string;
  annualMonthLabel: string;
  categoryLabel: string;
  paymentMethodLabel: string;
  paymentMethodPlaceholder: string;
  statusLabel: string;
  notesLabel: string;
  notesPlaceholder: string;
  saveChangesBtn: string;
  addSubscriptionBtn: string;
  deleteThisSubscriptionBtn: string;
  validationRequiredTitle: string;
  validationNameRequired: string;
  validationAmountTitle: string;
  validationAmountInvalid: string;
  validationDayTitle: string;
  validationDayInvalid: string;
  saveErrorTitle: string;
  saveErrorBody: string;
  photoPermTitle: string;
  photoPermBody: string;
  photoErrTitle: string;
  photoErrBody: string;

  // Modal de catálogo predefinido
  chooseServiceTitle: string;
  searchPlaceholder: string;
  allGroups: string;
  customSubscriptionBannerTitle: string;
  customSubscriptionBannerSub: string;
  noServiceFound: (query: string) => string;
  noServiceFoundSub: string;

  // Definições
  settingsTitle: string;
  settingsSubtitle: string;
  sectionAppearanceLanguage: string;
  themeLabel: string;
  themeDark: string;
  themeLight: string;
  languageLabel: string;
  langPT: string;
  langEN: string;
  sectionNotifications: string;
  paymentRemindersTitle: string;
  remindersScheduledCount: (count: number) => string;
  remindersDisabled: string;
  advanceNoticeLabel: string;
  repeatCountLabel: string;
  preferredHourLabel: string;
  testReminderBtn: string;
  rescheduleBtn: string;
  notifPermTitle: string;
  notifPermBody: string;
  notifWebTitle: string;
  notifWebBody: string;
  notifTestScheduledTitle: string;
  notifTestScheduledBody: string;
  notifNoPermTitle: string;
  notifNoPermBody: string;
  notifRescheduledTitle: string;
  notifRescheduledBody: (count: number) => string;
  notifRescheduledEmpty: string;
  dayOptionSameDay: string;
  dayOptionOne: string;
  dayOptionMany: (d: number) => string;
  repeatOptionOne: string;
  repeatOptionMany: (n: number) => string;

  sectionBackup: string;
  exportJsonFile: string;
  exportJsonFileSub: string;
  viewCopyJson: string;
  viewCopyJsonSub: string;
  importJsonFile: string;
  importJsonFileSub: string;
  importPasteJson: string;
  importPasteJsonSub: string;
  backupImportedTitle: string;
  backupImportedBody: (count: number) => string;
  backupImportErrorTitle: string;
  backupImportErrorFallback: string;

  sectionDataManagement: string;
  loadSampleDataTitle: string;
  loadSampleDataSub: string;
  loadSampleConfirmTitle: string;
  loadSampleConfirmBody: string;
  replaceBtn: string;
  clearAllTitle: string;
  clearAllSub: string;
  clearAllConfirmTitle: string;
  clearAllConfirmBody: string;
  clearAllConfirmBtn: string;
  footerLocalNote: string;

  // Modal JSON Backup
  jsonModalExportTitle: string;
  jsonModalImportTitle: string;
  jsonModalExportHint: string;
  jsonModalImportHint: string;
  copyJsonBtn: string;
  pasteBtn: string;
  restoreBackupBtn: string;
  importingBtn: string;
  copiedTitle: string;
  copiedBody: string;
  clipboardEmptyTitle: string;
  clipboardEmptyBody: string;
  jsonEmptyTitle: string;
  jsonEmptyBody: string;
  backupRestoredTitle: string;
  backupRestoredBody: (count: number) => string;

  // Aba Dívidas & Prestações
  debtsTitle: string;
  debtsSubtitle: string;
  debtsTotalRemaining: string;
  debtsPendingBadge: (count: number) => string;
  debtsPeopleLabel: string;
  debtsInstallmentsLabel: string;
  debtsTabPending: string;
  debtsTabSettled: string;
  debtsEmptyTitle: string;
  debtsEmptySub: string;
  debtsAddFirstCta: string;
  debtsAllSettledTitle: string;
  debtsAllSettledSub: string;
  debtsNoSettledTitle: string;
  debtsNoSettledSub: string;
  debtsPayInstallmentBtn: (nextIndex: number, total: number, amount: string) => string;
  debtsPayPartialBtn: string;
  debtsSettleBtn: string;
  debtsSettledBadge: string;
  debtsInstallmentsProgress: (paid: number, total: number) => string;
  debtsPaidOfTotal: (paid: string, total: string) => string;
  debtsDeleteAlertTitle: string;
  debtsDeleteAlertBody: (name: string) => string;
  debtFormNewTitle: string;
  debtFormEditTitle: string;
  debtTypeLabel: string;
  debtTypePerson: string;
  debtTypeInstallment: string;
  debtQuickProvidersLabel: string;
  debtOtherStoreOption: string;
  debtCreditorPersonLabel: string;
  debtCreditorPersonPlaceholder: string;
  debtCreditorStoreLabel: string;
  debtCreditorStorePlaceholder: string;
  debtDescriptionLabel: string;
  debtDescriptionPlaceholder: string;
  debtTotalAmountLabel: string;
  debtAlreadyPaidLabel: string;
  debtInstallmentsCountLabel: string;
  debtPaidInstallmentsLabel: string;
  debtInstallmentPreview: (count: number, perInst: string, remaining: string) => string;
  debtNextDueDateLabel: string;
  debtNoDate: string;
  debtDateToday: string;
  debtDateIn7Days: string;
  debtDateEndOfMonth: string;
  debtDatePlaceholder: string;
  debtValidationCreditor: string;
  debtValidationAmount: string;
  debtValidationInstallments: string;
  debtValidationDate: string;
  debtSaveBtn: string;
  debtSaveChangesBtn: string;
  debtDeleteThisBtn: string;
  debtPartialModalTitle: string;
  debtPartialRemainingHint: (remaining: string) => string;
  debtPartialAmountLabel: string;
  debtPartialConfirmBtn: string;
  debtPartialFullBtn: string;

  // Traduções de domínio
  categories: Record<SubscriptionCategory, string>;
  statuses: Record<SubscriptionStatus, string>;
  presetGroups: Record<PresetGroup, string>;
  paymentMethodPresets: Record<string, string>;
}

const PT_TRANSLATIONS: Translations = {
  appTitle: 'Mensalidades',
  tabHome: 'Início',
  tabDebts: 'Dívidas',
  tabSettings: 'Definições',
  btnNew: 'Nova',

  loadingSubscriptions: 'A carregar mensalidades...',
  monthlyTotal: 'Total mensal',
  unpaidCountBadge: (c) => `${c} por pagar`,
  includesAnnual: (c) =>
    c === 1 ? 'Inclui 1 anual (÷12)' : `Inclui ${c} anuais (÷12)`,
  annualEstimated: 'Anual estimado',
  remainingThisMonth: 'Falta pagar este mês',
  paidThisMonth: 'Pago este mês',
  allPaidShort: 'Tudo pago',
  toCancelSavingsPrefix: 'A cancelar: poupança de',
  perMonth: '/mês',
  perYear: '/ano',
  upcoming7DaysBanner: (c) =>
    c === 1
      ? '1 pagamento nos próximos 7 dias'
      : `${c} pagamentos nos próximos 7 dias`,
  tabUpcoming: 'Próximas',
  tabPrevious: 'Anteriores',
  allPaidTitle: 'Tudo pago este mês!',
  allPaidSub: 'Todas as tuas mensalidades estão na aba "Anteriores".',
  viewPrevious: 'Ver anteriores',
  noPreviousTitle: 'Sem pagamentos concluídos',
  noPreviousSub:
    'Quando marcares uma subscrição como paga em "Próximas", ela passa automaticamente para aqui.',
  spendingByCategory: 'Gasto mensal por categoria',

  markPaid: 'Marcar pago',
  undoPaid: 'Desfazer',
  paidNextPrefix: 'Pago · próx.',
  adjustedFromDay: (day) => `ajust. dia ${day}`,
  deleteAlertTitle: 'Apagar mensalidade',
  deleteAlertBody: (name) =>
    `Tens a certeza de que queres apagar "${name}"? Esta ação não pode ser anulada.`,
  cancel: 'Cancelar',
  delete: 'Apagar',
  save: 'Guardar',
  saving: 'A guardar...',

  emptyTitle: 'Ainda não tens mensalidades',
  emptySub:
    'Adiciona as tuas subscrições e despesas fixas para acompanhares o total mensal, anual e receberes avisos antes de cada débito.',
  addFirstCta: 'Adicionar primeira mensalidade',
  loadSamplesCta: 'Carregar exemplos para testar',

  newSubscription: 'Nova mensalidade',
  editSubscription: 'Editar mensalidade',
  popularServices: 'Serviços populares',
  seeAllCount: (c) => `Ver todos (${c})`,
  customOption: 'Personalizada',
  customPhotoActive: 'Foto personalizada ativa',
  brandLogoSelected: 'Logótipo oficial selecionado',
  customPhotoPromptTitle: 'Foto ou imagem personalizada',
  customPhotoBackupHint: 'Incluída automaticamente nas cópias de segurança JSON',
  customPhotoPickHint: 'Podes escolher uma foto da tua galeria',
  addPhoto: 'Adicionar foto',
  changePhoto: 'Trocar foto',
  removePhoto: 'Remover',
  loadingPhoto: 'A carregar...',
  serviceNameLabel: 'Nome do serviço *',
  serviceNamePlaceholder: 'Ex: Netflix, MEO, Ginásio local...',
  amountLabel: 'Valor (€) *',
  billingDayLabel: 'Dia de débito *',
  equivPerMonth: (f) => `Equivale a ${f} por mês`,
  equivPerYear: (f) => `Equivale a ${f} por ano`,
  shortMonthDayHint: (day) =>
    `Em meses com menos de ${day} dias (ex.: fevereiro ou abril), o débito ajusta automaticamente para o último dia do mês (28/29 ou 30), mantendo o dia ${day} nos restantes meses.`,
  billingCycleLabel: 'Ciclo de faturação',
  cycleMonthly: 'Mensal',
  cycleAnnual: 'Anual',
  annualMonthLabel: 'Mês da renovação anual',
  categoryLabel: 'Categoria',
  paymentMethodLabel: 'Método de pagamento',
  paymentMethodPlaceholder: 'Ou escreve outro método (ex: Cartão Revolut)',
  statusLabel: 'Estado',
  notesLabel: 'Notas opcionais',
  notesPlaceholder: 'Ex: Fim da fidelização, conta partilhada, plano atual...',
  saveChangesBtn: 'Guardar alterações',
  addSubscriptionBtn: 'Adicionar mensalidade',
  deleteThisSubscriptionBtn: 'Apagar esta mensalidade',
  validationRequiredTitle: 'Campo obrigatório',
  validationNameRequired: 'Indica o nome do serviço.',
  validationAmountTitle: 'Valor inválido',
  validationAmountInvalid:
    'Introduz um valor em euros superior a 0 (ex: 9,99).',
  validationDayTitle: 'Dia de débito inválido',
  validationDayInvalid: 'Escolhe um dia do mês entre 1 e 31.',
  saveErrorTitle: 'Erro ao guardar',
  saveErrorBody: 'Não foi possível guardar a mensalidade. Tenta novamente.',
  photoPermTitle: 'Permissão necessária',
  photoPermBody:
    'Ativa o acesso às Fotos nas Definições do iPhone para adicionares uma imagem personalizada.',
  photoErrTitle: 'Erro ao carregar imagem',
  photoErrBody:
    'Não foi possível processar a imagem selecionada. Tenta escolher outra foto.',

  chooseServiceTitle: 'Escolher serviço',
  searchPlaceholder: 'Pesquisar (ex: Spotify, Solinca, Google AI, DIGI...)',
  allGroups: 'Todos',
  customSubscriptionBannerTitle: 'Subscrição personalizada',
  customSubscriptionBannerSub:
    'Escreve o nome que quiseres e adiciona a tua própria foto',
  noServiceFound: (q) => `Nenhum serviço encontrado para "${q}"`,
  noServiceFoundSub:
    'Usa a opção "Subscrição personalizada" acima para criares qualquer serviço com foto própria.',

  settingsTitle: 'Definições',
  settingsSubtitle: 'Aparência, idioma, notificações e cópias de segurança',
  sectionAppearanceLanguage: 'APARÊNCIA E IDIOMA',
  themeLabel: 'Tema',
  themeDark: 'Modo noite',
  themeLight: 'Modo dia',
  languageLabel: 'Idioma',
  langPT: 'Português (PT)',
  langEN: 'English',
  sectionNotifications: 'NOTIFICAÇÕES LOCAIS',
  paymentRemindersTitle: 'Avisos de pagamento',
  remindersScheduledCount: (c) =>
    c === 1 ? '1 lembrete agendado' : `${c} lembretes agendados`,
  remindersDisabled: 'Notificações desativadas',
  advanceNoticeLabel: 'Antecedência do aviso',
  repeatCountLabel: 'Quantas vezes avisar por pagamento',
  preferredHourLabel: 'Hora preferida',
  testReminderBtn: 'Testar aviso',
  rescheduleBtn: 'Reagendar',
  notifPermTitle: 'Permissão necessária',
  notifPermBody:
    'Ativa as notificações para a aplicação Mensalidades nas Definições do iPhone para receberes os teus lembretes.',
  notifWebTitle: 'Indisponível na Web',
  notifWebBody:
    'As notificações locais funcionam apenas no telemóvel (iPhone/Android).',
  notifTestScheduledTitle: 'Notificação agendada',
  notifTestScheduledBody:
    'Vais receber uma notificação de teste dentro de 3 segundos.',
  notifNoPermTitle: 'Sem permissão',
  notifNoPermBody: 'Concede permissão de notificações nas Definições do iOS.',
  notifRescheduledTitle: 'Lembretes atualizados',
  notifRescheduledBody: (c) =>
    c === 1
      ? 'Foi agendado 1 lembrete com a tua configuração atual.'
      : `Foram agendados ${c} lembretes com a tua configuração atual.`,
  notifRescheduledEmpty:
    'Não existem lembretes ativos para agendar neste momento.',
  dayOptionSameDay: 'No dia',
  dayOptionOne: '1 dia',
  dayOptionMany: (d) => `${d} dias`,
  repeatOptionOne: '1 vez',
  repeatOptionMany: (n) => `${n} vezes`,

  sectionBackup: 'CÓPIA DE SEGURANÇA (JSON)',
  exportJsonFile: 'Exportar ficheiro JSON',
  exportJsonFileSub: 'Guardar em Ficheiros, iCloud Drive ou partilhar',
  viewCopyJson: 'Ver / Copiar JSON',
  viewCopyJsonSub: 'Copiar o texto da cópia de segurança diretamente',
  importJsonFile: 'Importar ficheiro JSON',
  importJsonFileSub: 'Restaurar a partir da app Ficheiros do iPhone',
  importPasteJson: 'Importar colando JSON',
  importPasteJsonSub: 'Colar manualmente o conteúdo de uma cópia de segurança',
  backupImportedTitle: 'Cópia de segurança importada',
  backupImportedBody: (c) =>
    c === 1
      ? 'Foi restaurada 1 mensalidade com sucesso.'
      : `Foram restauradas ${c} mensalidades com sucesso.`,
  backupImportErrorTitle: 'Erro ao importar',
  backupImportErrorFallback:
    'Não foi possível ler o ficheiro JSON selecionado.',

  sectionDataManagement: 'GESTÃO DE DADOS',
  loadSampleDataTitle: 'Carregar dados de exemplo',
  loadSampleDataSub: 'Preenche com 5 mensalidades habituais em Portugal',
  loadSampleConfirmTitle: 'Carregar dados de exemplo',
  loadSampleConfirmBody:
    'Isto irá substituir as mensalidades atuais por 5 exemplos. Queres continuar?',
  replaceBtn: 'Substituir',
  clearAllTitle: 'Apagar todos os dados',
  clearAllSub: 'Remove todas as mensalidades do dispositivo',
  clearAllConfirmTitle: 'Apagar todos os dados',
  clearAllConfirmBody:
    'Esta ação elimina todas as tuas mensalidades guardadas e cancela todos os lembretes. Recomenda-se exportar uma cópia de segurança primeiro.',
  clearAllConfirmBtn: 'Apagar tudo',
  footerLocalNote:
    'Mensalidades v1.3.1 · Dados guardados 100% localmente no dispositivo',

  jsonModalExportTitle: 'Cópia de segurança (JSON)',
  jsonModalImportTitle: 'Importar (Colar JSON)',
  jsonModalExportHint:
    'Podes copiar este JSON para guardar nas Notas, iCloud ou computador.',
  jsonModalImportHint:
    'Cola abaixo o conteúdo de um ficheiro exportado anteriormente. Os dados atuais serão substituídos.',
  copyJsonBtn: 'Copiar JSON',
  pasteBtn: 'Colar',
  restoreBackupBtn: 'Restaurar dados',
  importingBtn: 'A importar...',
  copiedTitle: 'Copiado',
  copiedBody: 'O JSON foi copiado para a área de transferência.',
  clipboardEmptyTitle: 'Área de transferência vazia',
  clipboardEmptyBody: 'Não foi encontrado texto para colar.',
  jsonEmptyTitle: 'JSON vazio',
  jsonEmptyBody: 'Cola primeiro o conteúdo do teu ficheiro JSON.',
  backupRestoredTitle: 'Dados restaurados',
  backupRestoredBody: (c) =>
    c === 1
      ? 'Foi importada 1 mensalidade.'
      : `Foram importadas ${c} mensalidades.`,

  debtsTitle: 'Dívidas',
  debtsSubtitle: 'Pessoas e pagamentos em prestações',
  debtsTotalRemaining: 'Total em falta',
  debtsPendingBadge: (c) => (c === 1 ? '1 pendente' : `${c} pendentes`),
  debtsPeopleLabel: 'A pessoas',
  debtsInstallmentsLabel: 'Prestações (Klarna...)',
  debtsTabPending: 'Em falta',
  debtsTabSettled: 'Liquidadas',
  debtsEmptyTitle: 'Sem dívidas registadas',
  debtsEmptySub:
    'Regista facilmente dinheiro que deves a amigos/família ou compras em prestações como Klarna, PayPal 3x ou lojas.',
  debtsAddFirstCta: 'Adicionar primeira dívida',
  debtsAllSettledTitle: 'Sem dívidas em falta!',
  debtsAllSettledSub: 'Todas as tuas contas estão liquidadas.',
  debtsNoSettledTitle: 'Ainda sem histórico liquidado',
  debtsNoSettledSub:
    'Quando liquidares uma dívida ou terminares as prestações, ela aparece aqui.',
  debtsPayInstallmentBtn: (next, total, amount) =>
    `Pagar ${next}/${total} (${amount})`,
  debtsPayPartialBtn: 'Abater',
  debtsSettleBtn: 'Liquidar',
  debtsSettledBadge: 'Liquidada',
  debtsInstallmentsProgress: (paid, total) => `${paid}/${total} pagas`,
  debtsPaidOfTotal: (paid, total) => `Pago ${paid} de ${total}`,
  debtsDeleteAlertTitle: 'Apagar registo',
  debtsDeleteAlertBody: (name) =>
    `Tens a certeza de que queres apagar "${name}"? Esta ação não pode ser anulada.`,
  debtFormNewTitle: 'Nova dívida / prestação',
  debtFormEditTitle: 'Editar dívida',
  debtTypeLabel: 'Tipo',
  debtTypePerson: 'Pessoa',
  debtTypeInstallment: 'Prestações (Klarna...)',
  debtQuickProvidersLabel: 'Serviço rápido',
  debtOtherStoreOption: 'Outra loja',
  debtCreditorPersonLabel: 'A quem deves? *',
  debtCreditorPersonPlaceholder: 'Ex: João, Mãe, Maria...',
  debtCreditorStoreLabel: 'Serviço ou loja *',
  debtCreditorStorePlaceholder: 'Ex: Klarna, PayPal 3x, Worten...',
  debtDescriptionLabel: 'Motivo / artigo (opcional)',
  debtDescriptionPlaceholder: 'Ex: Jantar sexta, Ténis Nike, Viagem...',
  debtTotalAmountLabel: 'Valor total (€) *',
  debtAlreadyPaidLabel: 'Já pago (€)',
  debtInstallmentsCountLabel: 'Nº prestações',
  debtPaidInstallmentsLabel: 'Já pagas',
  debtInstallmentPreview: (count, perInst, rem) =>
    `${count}x de ${perInst} · Em falta: ${rem}`,
  debtNextDueDateLabel: 'Próxima data de pagamento (opcional)',
  debtNoDate: 'Sem data',
  debtDateToday: 'Hoje',
  debtDateIn7Days: 'Em 7 dias',
  debtDateEndOfMonth: 'Fim do mês',
  debtDatePlaceholder: 'DD/MM/AAAA',
  debtValidationCreditor: 'Indica o nome da pessoa ou loja/serviço.',
  debtValidationAmount: 'Introduz um valor total superior a 0 €.',
  debtValidationInstallments: 'Indica entre 2 e 60 prestações.',
  debtValidationDate: 'Usa o formato DD/MM/AAAA (ex: 25/12/2026) ou deixa vazio.',
  debtSaveBtn: 'Adicionar dívida',
  debtSaveChangesBtn: 'Guardar alterações',
  debtDeleteThisBtn: 'Apagar este registo',
  debtPartialModalTitle: 'Abater valor',
  debtPartialRemainingHint: (rem) => `Valor ainda em falta: ${rem}`,
  debtPartialAmountLabel: 'Quanto pagaste agora (€)?',
  debtPartialConfirmBtn: 'Registar pagamento',
  debtPartialFullBtn: 'Liquidar tudo',

  categories: {
    'Casa & Contas': 'Casa & Contas',
    'Subscrições Digitais': 'Subscrições Digitais',
    Telecomunicações: 'Telecomunicações',
    'Ginásio & Saúde': 'Ginásio & Saúde',
    Transportes: 'Transportes',
    Outros: 'Outros',
  },
  statuses: {
    Essencial: 'Essencial',
    'Usado frequentemente': 'Usado frequentemente',
    'A cancelar': 'A cancelar',
  },
  presetGroups: {
    'Casa & Contas': 'Casa & Contas',
    'Streaming & Música': 'Streaming & Música',
    'IA & Cloud': 'IA & Cloud',
    'Ginásios PT': 'Ginásios PT',
    'Clubes & Desporto': 'Clubes & Desporto',
    'Telecomunicações PT': 'Telecomunicações PT',
    'Transportes PT': 'Transportes PT',
    'Gaming & Outros': 'Gaming & Outros',
  },
  paymentMethodPresets: {
    'Cartão principal': 'Cartão principal',
    'MB WAY': 'MB WAY',
    'Débito direto': 'Débito direto',
    Transferência: 'Transferência',
    Dinheiro: 'Dinheiro',
    PayPal: 'PayPal',
  },
};

const EN_TRANSLATIONS: Translations = {
  appTitle: 'Subscriptions',
  tabHome: 'Home',
  tabDebts: 'Debts',
  tabSettings: 'Settings',
  btnNew: 'New',

  loadingSubscriptions: 'Loading subscriptions...',
  monthlyTotal: 'Monthly total',
  unpaidCountBadge: (c) => `${c} unpaid`,
  includesAnnual: (c) =>
    c === 1 ? 'Includes 1 annual (÷12)' : `Includes ${c} annual (÷12)`,
  annualEstimated: 'Estimated annual',
  remainingThisMonth: 'Left to pay this month',
  paidThisMonth: 'Paid this month',
  allPaidShort: 'All paid',
  toCancelSavingsPrefix: 'To cancel: save',
  perMonth: '/mo',
  perYear: '/yr',
  upcoming7DaysBanner: (c) =>
    c === 1
      ? '1 payment in the next 7 days'
      : `${c} payments in the next 7 days`,
  tabUpcoming: 'Upcoming',
  tabPrevious: 'Previous',
  allPaidTitle: 'All paid this month!',
  allPaidSub: 'All your subscriptions are in the "Previous" tab.',
  viewPrevious: 'View previous',
  noPreviousTitle: 'No completed payments yet',
  noPreviousSub:
    'Once you mark a subscription as paid in "Upcoming", it will appear here.',
  spendingByCategory: 'Monthly spend by category',

  markPaid: 'Mark paid',
  undoPaid: 'Undo',
  paidNextPrefix: 'Paid · next',
  adjustedFromDay: (day) => `adj. day ${day}`,
  deleteAlertTitle: 'Delete subscription',
  deleteAlertBody: (name) =>
    `Are you sure you want to delete "${name}"? This action cannot be undone.`,
  cancel: 'Cancel',
  delete: 'Delete',
  save: 'Save',
  saving: 'Saving...',

  emptyTitle: 'No subscriptions yet',
  emptySub:
    'Add your recurring subscriptions and fixed bills to track monthly and annual totals and receive local reminders.',
  addFirstCta: 'Add first subscription',
  loadSamplesCta: 'Load sample data',

  newSubscription: 'New subscription',
  editSubscription: 'Edit subscription',
  popularServices: 'Popular services',
  seeAllCount: (c) => `See all (${c})`,
  customOption: 'Custom',
  customPhotoActive: 'Custom photo active',
  brandLogoSelected: 'Official app logo selected',
  customPhotoPromptTitle: 'Custom photo or image',
  customPhotoBackupHint: 'Automatically included in JSON backups',
  customPhotoPickHint: 'Choose a photo from your library',
  addPhoto: 'Add photo',
  changePhoto: 'Change photo',
  removePhoto: 'Remove',
  loadingPhoto: 'Loading...',
  serviceNameLabel: 'Service name *',
  serviceNamePlaceholder: 'e.g. Netflix, MEO, Local gym...',
  amountLabel: 'Amount (€) *',
  billingDayLabel: 'Billing day *',
  equivPerMonth: (f) => `Equivalent to ${f} per month`,
  equivPerYear: (f) => `Equivalent to ${f} per year`,
  shortMonthDayHint: (day) =>
    `In months with fewer than ${day} days (e.g. Feb or Apr), the due date automatically adjusts to the last day of the month (28/29 or 30), keeping day ${day} in other months.`,
  billingCycleLabel: 'Billing cycle',
  cycleMonthly: 'Monthly',
  cycleAnnual: 'Annual',
  annualMonthLabel: 'Annual renewal month',
  categoryLabel: 'Category',
  paymentMethodLabel: 'Payment method',
  paymentMethodPlaceholder: 'Or enter another method (e.g. Revolut card)',
  statusLabel: 'Status',
  notesLabel: 'Optional notes',
  notesPlaceholder: 'e.g. Contract end date, shared plan, notes...',
  saveChangesBtn: 'Save changes',
  addSubscriptionBtn: 'Add subscription',
  deleteThisSubscriptionBtn: 'Delete this subscription',
  validationRequiredTitle: 'Required field',
  validationNameRequired: 'Please enter the service name.',
  validationAmountTitle: 'Invalid amount',
  validationAmountInvalid: 'Please enter an amount greater than 0 (e.g. 9.99).',
  validationDayTitle: 'Invalid billing day',
  validationDayInvalid: 'Please choose a day of the month between 1 and 31.',
  saveErrorTitle: 'Save failed',
  saveErrorBody: 'Could not save the subscription. Please try again.',
  photoPermTitle: 'Permission required',
  photoPermBody:
    'Enable Photos access in iPhone Settings to pick a custom image.',
  photoErrTitle: 'Image error',
  photoErrBody:
    'Could not process the selected image. Please try another photo.',

  chooseServiceTitle: 'Choose service',
  searchPlaceholder: 'Search (e.g. Spotify, Solinca, Google AI, DIGI...)',
  allGroups: 'All',
  customSubscriptionBannerTitle: 'Custom subscription',
  customSubscriptionBannerSub: 'Type any name and attach your own photo',
  noServiceFound: (q) => `No service found for "${q}"`,
  noServiceFoundSub:
    'Use "Custom subscription" above to add any service with your own photo.',

  settingsTitle: 'Settings',
  settingsSubtitle: 'Appearance, language, notifications, and backups',
  sectionAppearanceLanguage: 'APPEARANCE & LANGUAGE',
  themeLabel: 'Theme',
  themeDark: 'Dark mode',
  themeLight: 'Light mode',
  languageLabel: 'Language',
  langPT: 'Português (PT)',
  langEN: 'English',
  sectionNotifications: 'LOCAL NOTIFICATIONS',
  paymentRemindersTitle: 'Payment reminders',
  remindersScheduledCount: (c) =>
    c === 1 ? '1 reminder scheduled' : `${c} reminders scheduled`,
  remindersDisabled: 'Notifications disabled',
  advanceNoticeLabel: 'Notify in advance',
  repeatCountLabel: 'How many times per payment',
  preferredHourLabel: 'Preferred time',
  testReminderBtn: 'Test reminder',
  rescheduleBtn: 'Reschedule',
  notifPermTitle: 'Permission required',
  notifPermBody:
    'Enable notifications for Subscriptions in iPhone Settings to receive payment reminders.',
  notifWebTitle: 'Unavailable on Web',
  notifWebBody: 'Local notifications only work on mobile devices (iOS/Android).',
  notifTestScheduledTitle: 'Test scheduled',
  notifTestScheduledBody: 'You will receive a test notification in 3 seconds.',
  notifNoPermTitle: 'No permission',
  notifNoPermBody: 'Grant notification permission in iOS Settings.',
  notifRescheduledTitle: 'Reminders updated',
  notifRescheduledBody: (c) =>
    c === 1
      ? '1 reminder scheduled with your current settings.'
      : `${c} reminders scheduled with your current settings.`,
  notifRescheduledEmpty: 'There are no active reminders to schedule right now.',
  dayOptionSameDay: 'Same day',
  dayOptionOne: '1 day',
  dayOptionMany: (d) => `${d} days`,
  repeatOptionOne: '1 time',
  repeatOptionMany: (n) => `${n} times`,

  sectionBackup: 'JSON BACKUP',
  exportJsonFile: 'Export JSON file',
  exportJsonFileSub: 'Save to Files, iCloud Drive, or share',
  viewCopyJson: 'View / Copy JSON',
  viewCopyJsonSub: 'Copy the backup text directly',
  importJsonFile: 'Import JSON file',
  importJsonFileSub: 'Restore from the iPhone Files app',
  importPasteJson: 'Import by pasting JSON',
  importPasteJsonSub: 'Paste backup text manually',
  backupImportedTitle: 'Backup imported',
  backupImportedBody: (c) =>
    c === 1
      ? '1 subscription restored successfully.'
      : `${c} subscriptions restored successfully.`,
  backupImportErrorTitle: 'Import error',
  backupImportErrorFallback: 'Could not read the selected JSON file.',

  sectionDataManagement: 'DATA MANAGEMENT',
  loadSampleDataTitle: 'Load sample data',
  loadSampleDataSub: 'Populate with 5 common Portuguese subscriptions',
  loadSampleConfirmTitle: 'Load sample data',
  loadSampleConfirmBody:
    'This will replace your current subscriptions with 5 examples. Continue?',
  replaceBtn: 'Replace',
  clearAllTitle: 'Delete all data',
  clearAllSub: 'Remove all subscriptions from this device',
  clearAllConfirmTitle: 'Delete all data',
  clearAllConfirmBody:
    'This removes all saved subscriptions and cancels all reminders. Exporting a JSON backup first is recommended.',
  clearAllConfirmBtn: 'Delete all',
  footerLocalNote:
    'Mensalidades v1.3.1 · Data stored 100% locally on your device',

  jsonModalExportTitle: 'JSON Backup',
  jsonModalImportTitle: 'Import (Paste JSON)',
  jsonModalExportHint:
    'Copy this JSON to save it in Notes, iCloud, or your computer.',
  jsonModalImportHint:
    'Paste the contents of a previously exported backup below. Current data will be replaced.',
  copyJsonBtn: 'Copy JSON',
  pasteBtn: 'Paste',
  restoreBackupBtn: 'Restore data',
  importingBtn: 'Importing...',
  copiedTitle: 'Copied',
  copiedBody: 'Backup JSON copied to clipboard.',
  clipboardEmptyTitle: 'Clipboard empty',
  clipboardEmptyBody: 'No text found to paste.',
  jsonEmptyTitle: 'Empty JSON',
  jsonEmptyBody: 'Please paste your JSON backup first.',
  backupRestoredTitle: 'Data restored',
  backupRestoredBody: (c) =>
    c === 1 ? '1 subscription imported.' : `${c} subscriptions imported.`,

  debtsTitle: 'Debts',
  debtsSubtitle: 'People & instalment plans',
  debtsTotalRemaining: 'Total remaining',
  debtsPendingBadge: (c) => (c === 1 ? '1 pending' : `${c} pending`),
  debtsPeopleLabel: 'Owed to people',
  debtsInstallmentsLabel: 'Instalments (Klarna...)',
  debtsTabPending: 'Pending',
  debtsTabSettled: 'Settled',
  debtsEmptyTitle: 'No debts recorded',
  debtsEmptySub:
    'Easily track money owed to friends/family or split purchases like Klarna, PayPal Pay in 3, or store plans.',
  debtsAddFirstCta: 'Add first debt',
  debtsAllSettledTitle: 'All settled up!',
  debtsAllSettledSub: 'You have no pending debts or instalments.',
  debtsNoSettledTitle: 'No settled history yet',
  debtsNoSettledSub:
    'Once you settle a debt or finish all instalments, it will show up here.',
  debtsPayInstallmentBtn: (next, total, amount) =>
    `Pay ${next}/${total} (${amount})`,
  debtsPayPartialBtn: 'Pay part',
  debtsSettleBtn: 'Settle',
  debtsSettledBadge: 'Settled',
  debtsInstallmentsProgress: (paid, total) => `${paid}/${total} paid`,
  debtsPaidOfTotal: (paid, total) => `Paid ${paid} of ${total}`,
  debtsDeleteAlertTitle: 'Delete entry',
  debtsDeleteAlertBody: (name) =>
    `Are you sure you want to delete "${name}"? This cannot be undone.`,
  debtFormNewTitle: 'New debt / instalment',
  debtFormEditTitle: 'Edit debt',
  debtTypeLabel: 'Type',
  debtTypePerson: 'Person',
  debtTypeInstallment: 'Instalments (Klarna...)',
  debtQuickProvidersLabel: 'Quick provider',
  debtOtherStoreOption: 'Other store',
  debtCreditorPersonLabel: 'Who do you owe? *',
  debtCreditorPersonPlaceholder: 'e.g. John, Mum, Sarah...',
  debtCreditorStoreLabel: 'Provider or store *',
  debtCreditorStorePlaceholder: 'e.g. Klarna, PayPal 3x, Apple...',
  debtDescriptionLabel: 'Reason / item (optional)',
  debtDescriptionPlaceholder: 'e.g. Friday dinner, Nike sneakers, Flight...',
  debtTotalAmountLabel: 'Total amount (€) *',
  debtAlreadyPaidLabel: 'Already paid (€)',
  debtInstallmentsCountLabel: 'Instalments',
  debtPaidInstallmentsLabel: 'Paid so far',
  debtInstallmentPreview: (count, perInst, rem) =>
    `${count}x of ${perInst} · Remaining: ${rem}`,
  debtNextDueDateLabel: 'Next due date (optional)',
  debtNoDate: 'No date',
  debtDateToday: 'Today',
  debtDateIn7Days: 'In 7 days',
  debtDateEndOfMonth: 'End of month',
  debtDatePlaceholder: 'DD/MM/YYYY',
  debtValidationCreditor: 'Please enter the person or store/provider name.',
  debtValidationAmount: 'Please enter a total amount greater than €0.',
  debtValidationInstallments: 'Please enter between 2 and 60 instalments.',
  debtValidationDate: 'Use DD/MM/YYYY format (e.g. 25/12/2026) or leave blank.',
  debtSaveBtn: 'Add debt',
  debtSaveChangesBtn: 'Save changes',
  debtDeleteThisBtn: 'Delete this entry',
  debtPartialModalTitle: 'Record partial payment',
  debtPartialRemainingHint: (rem) => `Remaining balance: ${rem}`,
  debtPartialAmountLabel: 'How much did you pay now (€)?',
  debtPartialConfirmBtn: 'Save payment',
  debtPartialFullBtn: 'Settle full amount',

  categories: {
    'Casa & Contas': 'Home & Bills',
    'Subscrições Digitais': 'Digital Subscriptions',
    Telecomunicações: 'Telecoms',
    'Ginásio & Saúde': 'Gym & Health',
    Transportes: 'Transport',
    Outros: 'Other',
  },
  statuses: {
    Essencial: 'Essential',
    'Usado frequentemente': 'Frequently used',
    'A cancelar': 'To cancel',
  },
  presetGroups: {
    'Casa & Contas': 'Home & Bills',
    'Streaming & Música': 'Streaming & Music',
    'IA & Cloud': 'AI & Cloud',
    'Ginásios PT': 'Gyms (PT)',
    'Clubes & Desporto': 'Clubs & Sports',
    'Telecomunicações PT': 'Telecoms (PT)',
    'Transportes PT': 'Transport (PT)',
    'Gaming & Outros': 'Gaming & Other',
  },
  paymentMethodPresets: {
    'Cartão principal': 'Main card',
    'MB WAY': 'MB WAY',
    'Débito direto': 'Direct debit',
    Transferência: 'Bank transfer',
    Dinheiro: 'Cash',
    PayPal: 'PayPal',
  },
};

export function getTranslations(language: AppLanguage): Translations {
  return language === 'en' ? EN_TRANSLATIONS : PT_TRANSLATIONS;
}

export function translatePaymentMethod(
  method: string,
  t: Translations,
): string {
  return t.paymentMethodPresets[method] ?? method;
}

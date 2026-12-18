export type DebtType = 'person' | 'installment';

export type DebtProviderId = 'klarna' | 'paypal' | 'scalapay' | 'revolut';

export interface DebtItem {
  id: string;
  /** Nome da pessoa ou serviço/loja (ex: "João", "Klarna", "Worten") */
  creditor: string;
  /** Motivo ou artigo (ex: "Jantar sexta", "Ténis Nike") */
  description?: string;
  /** 'person' = Pessoa, 'installment' = Prestações (Klarna, PayPal 3x, etc.) */
  type: DebtType;
  /** Valor total original em euros (€) */
  totalAmount: number;
  /** Valor já pago em euros (€) */
  paidAmount: number;
  /** Número total de prestações (quando type === 'installment') */
  totalInstallments?: number;
  /** Quantas prestações já foram pagas (0..totalInstallments) */
  paidInstallments?: number;
  /** Próxima data prevista de pagamento no formato YYYY-MM-DD (opcional) */
  nextDueDate?: string;
  /** Método de pagamento (ex: MB WAY, Transferência, Klarna) */
  paymentMethod?: string;
  /** Logótipo oficial do fornecedor (quando aplicável) */
  providerId?: DebtProviderId;
  /** Notas opcionais */
  notes?: string;
  /** Indica se a dívida está totalmente liquidada */
  settled: boolean;
  settledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type DebtInput = Omit<
  DebtItem,
  'id' | 'settled' | 'settledAt' | 'createdAt' | 'updatedAt'
>;

export const DEBT_PAYMENT_METHODS: string[] = [
  'MB WAY',
  'Transferência',
  'Cartão principal',
  'Dinheiro',
  'PayPal',
];

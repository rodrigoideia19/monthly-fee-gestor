import type { ImageSourcePropType } from 'react-native';
import type { DebtProviderId } from '../types/debt';

export interface DebtProviderPreset {
  id: DebtProviderId;
  name: string;
  defaultInstallments: number;
  defaultMethod: string;
  logo: ImageSourcePropType;
}

export const DEBT_PROVIDER_PRESETS: DebtProviderPreset[] = [
  {
    id: 'klarna',
    name: 'Klarna',
    defaultInstallments: 3,
    defaultMethod: 'Cartão principal',
    logo: require('../../assets/brands/klarna.png'),
  },
  {
    id: 'paypal',
    name: 'PayPal 3x',
    defaultInstallments: 3,
    defaultMethod: 'PayPal',
    logo: require('../../assets/brands/paypal.png'),
  },
  {
    id: 'scalapay',
    name: 'Scalapay',
    defaultInstallments: 3,
    defaultMethod: 'Cartão principal',
    logo: require('../../assets/brands/scalapay.png'),
  },
  {
    id: 'revolut',
    name: 'Revolut',
    defaultInstallments: 3,
    defaultMethod: 'Cartão principal',
    logo: require('../../assets/brands/revolut.png'),
  },
];

const PROVIDER_MAP = new Map<DebtProviderId, DebtProviderPreset>(
  DEBT_PROVIDER_PRESETS.map((p) => [p.id, p]),
);

export function getDebtProviderById(
  id?: DebtProviderId,
): DebtProviderPreset | undefined {
  if (!id) {
    return undefined;
  }
  return PROVIDER_MAP.get(id);
}

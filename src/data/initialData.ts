import type { AppSettings, SectorConfig, SectorId } from '../types';

export const SECTORS: SectorConfig[] = [
  {
    id: 'mantimento',
    name: 'Mantimento',
    shortName: 'Mantimento',
    emoji: '🧺',
    cardBg: 'bg-[#FEF7DC]',
    cardBorder: 'border-[#EAE0B8]',
    divider: 'border-[#EDE2BA]',
    accentText: 'text-[#735107]',
    selectedBg: 'bg-[#FCECB4]',
    checkboxFill: 'bg-[#9E6E08] border-[#9E6E08]',
    checkboxBorder: 'border-[#9E6E08]/55',
    inputBg: 'bg-white/80',
    buttonBg: 'bg-[#8A5F07]',
    buttonHover: 'hover:bg-[#704C05]',
  },
  {
    id: 'higiene',
    name: 'Produto de higiene',
    shortName: 'Higiene',
    emoji: '🧴',
    cardBg: 'bg-[#EAF4FE]',
    cardBorder: 'border-[#C8DEF4]',
    divider: 'border-[#CEE1F5]',
    accentText: 'text-[#184E84]',
    selectedBg: 'bg-[#D3E8FD]',
    checkboxFill: 'bg-[#1D66B2] border-[#1D66B2]',
    checkboxBorder: 'border-[#1D66B2]/55',
    inputBg: 'bg-white/85',
    buttonBg: 'bg-[#1A5CA1]',
    buttonHover: 'hover:bg-[#154A82]',
  },
  {
    id: 'limpeza',
    name: 'Produto de limpeza',
    shortName: 'Limpeza',
    emoji: '🧹',
    cardBg: 'bg-[#E6F6EE]',
    cardBorder: 'border-[#C2E2D2]',
    divider: 'border-[#C9E5D7]',
    accentText: 'text-[#135B41]',
    selectedBg: 'bg-[#CCEBD9]',
    checkboxFill: 'bg-[#157855] border-[#157855]',
    checkboxBorder: 'border-[#157855]/55',
    inputBg: 'bg-white/85',
    buttonBg: 'bg-[#157150]',
    buttonHover: 'hover:bg-[#105A3F]',
  },
  {
    id: 'frios',
    name: 'Frios (e açougue/hortifrúti)',
    shortName: 'Frios',
    emoji: '🧀',
    cardBg: 'bg-[#FDEEEB]',
    cardBorder: 'border-[#F0CFC8]',
    divider: 'border-[#F2D3CC]',
    accentText: 'text-[#8B2B1F]',
    selectedBg: 'bg-[#FAD9D2]',
    checkboxFill: 'bg-[#B93A2B] border-[#B93A2B]',
    checkboxBorder: 'border-[#B93A2B]/55',
    inputBg: 'bg-white/85',
    buttonBg: 'bg-[#A63325]',
    buttonHover: 'hover:bg-[#892A1E]',
  },
];

export const SECTOR_MAP: Record<SectorId, SectorConfig> = SECTORS.reduce(
  (acc, sector) => {
    acc[sector.id] = sector;
    return acc;
  },
  {} as Record<SectorId, SectorConfig>
);

export interface SeedItemDefinition {
  id: string;
  sectorId: SectorId;
  quantity: string;
  name: string;
}

export const SEED_ITEMS: SeedItemDefinition[] = [
  // Mantimento (21 itens)
  { id: 'mant-01', sectorId: 'mantimento', quantity: '4', name: 'fubá de arroz' },
  { id: 'mant-02', sectorId: 'mantimento', quantity: '4', name: 'leite s/ lactose' },
  { id: 'mant-03', sectorId: 'mantimento', quantity: '2', name: 'goma p/ tapioca' },
  { id: 'mant-04', sectorId: 'mantimento', quantity: '5', name: 'aveia em flocos' },
  { id: 'mant-05', sectorId: 'mantimento', quantity: '', name: 'açúcar' },
  { id: 'mant-06', sectorId: 'mantimento', quantity: '2', name: 'canela em pó' },
  { id: 'mant-07', sectorId: 'mantimento', quantity: '3', name: 'milho e ervilha' },
  { id: 'mant-08', sectorId: 'mantimento', quantity: '', name: 'adoçante stévia' },
  { id: 'mant-09', sectorId: 'mantimento', quantity: '', name: 'sal marinho integral' },
  { id: 'mant-10', sectorId: 'mantimento', quantity: '', name: 'farinha de arroz' },
  { id: 'mant-11', sectorId: 'mantimento', quantity: '4', name: 'bolacha integral' },
  { id: 'mant-12', sectorId: 'mantimento', quantity: '', name: 'fermento em pó' },
  { id: 'mant-13', sectorId: 'mantimento', quantity: '', name: 'gelatina p/ sabor' },
  { id: 'mant-14', sectorId: 'mantimento', quantity: '2', name: 'filtro p/ café nº 103' },
  { id: 'mant-15', sectorId: 'mantimento', quantity: '', name: 'alho' },
  { id: 'mant-16', sectorId: 'mantimento', quantity: '', name: 'vinagre de álcool' },
  { id: 'mant-17', sectorId: 'mantimento', quantity: '', name: 'óleo de côco' },
  { id: 'mant-18', sectorId: 'mantimento', quantity: '1 cx.', name: 'creme de leite' },
  { id: 'mant-19', sectorId: 'mantimento', quantity: '1 cx.', name: 'leite condensado' },
  { id: 'mant-20', sectorId: 'mantimento', quantity: '', name: 'farinha de trigo s/ fermento' },
  { id: 'mant-21', sectorId: 'mantimento', quantity: '', name: 'barra de chocolate meio amargo' },

  // Produto de higiene (9 itens)
  { id: 'higi-01', sectorId: 'higiene', quantity: '2', name: 'creme dental colgate' },
  { id: 'higi-02', sectorId: 'higiene', quantity: '6', name: 'sabonete palmolive' },
  { id: 'higi-03', sectorId: 'higiene', quantity: '', name: 'escova dental infantil tandy' },
  { id: 'higi-04', sectorId: 'higiene', quantity: '1', name: 'creme dental tandy' },
  { id: 'higi-05', sectorId: 'higiene', quantity: '2', name: "sabonete glicerinado johnson's" },
  { id: 'higi-06', sectorId: 'higiene', quantity: '1', name: 'desodorante aerosol rexona' },
  { id: 'higi-07', sectorId: 'higiene', quantity: '', name: 'papel higiênico' },
  { id: 'higi-08', sectorId: 'higiene', quantity: '', name: 'sabonete líquido adulto' },
  { id: 'higi-09', sectorId: 'higiene', quantity: '1', name: 'desodorante rolon' },

  // Produto de limpeza (9 itens)
  { id: 'limp-01', sectorId: 'limpeza', quantity: '', name: 'detergente p/ louça neutro' },
  { id: 'limp-02', sectorId: 'limpeza', quantity: '', name: 'sabão líquido' },
  { id: 'limp-03', sectorId: 'limpeza', quantity: '', name: 'desinfetante dragão' },
  { id: 'limp-04', sectorId: 'limpeza', quantity: '', name: 'SBP pastilha' },
  { id: 'limp-05', sectorId: 'limpeza', quantity: '', name: 'água sanitária' },
  { id: 'limp-06', sectorId: 'limpeza', quantity: '', name: 'papel toalha' },
  { id: 'limp-07', sectorId: 'limpeza', quantity: '', name: 'sabão em pó s/ perfume' },
  { id: 'limp-08', sectorId: 'limpeza', quantity: '', name: 'sabão em barra glicerinado' },
  { id: 'limp-09', sectorId: 'limpeza', quantity: '', name: 'álcool 70' },

  // Frios (e açougue/hortifrúti) (6 itens)
  { id: 'frio-01', sectorId: 'frios', quantity: '', name: 'queijo parmesão presidente' },
  { id: 'frio-02', sectorId: 'frios', quantity: '', name: 'manteiga presidente' },
  { id: 'frio-03', sectorId: 'frios', quantity: '', name: 'atum em posta (pequeno)' },
  { id: 'frio-04', sectorId: 'frios', quantity: '', name: 'frango (boa quantidade)' },
  { id: 'frio-05', sectorId: 'frios', quantity: '', name: 'pimentão amarelo ou vermelho' },
  { id: 'frio-06', sectorId: 'frios', quantity: '', name: 'batata inglesa' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  whatsappNumber: '',
  emailRecipient: '',
  recipientName: '',
};

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  const values = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(values);
    for (let i = 0; i < 6; i++) {
      result += alphabet[values[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      result += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return result;
}

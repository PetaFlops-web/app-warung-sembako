import type { KeeperItem } from '../../types/keeper';

export const KEEPERS_DUMMY_ITEMS: KeeperItem[] = [
  {
    id: 2,
    nama: 'Mbak Sari',
    email: 'sari.penjaga@warung.id',
    peran: 'KEEPER',
    aktif: true,
    dibuat_pada: '2026-12-01T08:00:00.000Z',
    diperbarui_pada: '2026-12-18T10:30:00.000Z',
  },
  {
    id: 3,
    nama: 'Mas Budi',
    email: 'budi.kasir@warung.id',
    peran: 'KEEPER',
    aktif: true,
    dibuat_pada: '2026-12-05T09:15:00.000Z',
    diperbarui_pada: '2026-12-17T14:20:00.000Z',
  },
  {
    id: 4,
    nama: 'Rina',
    email: 'rina.lama@warung.id',
    peran: 'KEEPER',
    aktif: false,
    dibuat_pada: '2026-11-20T07:45:00.000Z',
    diperbarui_pada: '2026-12-10T16:00:00.000Z',
  },
];

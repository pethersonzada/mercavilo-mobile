export type BackupList = {
  id: number;
  name: string;
  plannedAt: string | null;
  createdAt: string;
};

export type BackupItem = {
  id: number;
  listId: number;
  name: string;
  productId: string | null;
  selectedProductName: string | null;
  checked: number;
  quantity: number;
  unit: string;
  position: number | null;
  createdAt: string;
};

export type ShoppingBackup = {
  format: 'mercavilo-shopping-backup';
  version: 1;
  exportedAt: string;
  lists: BackupList[];
  items: BackupItem[];
};

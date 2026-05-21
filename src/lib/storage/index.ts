export interface SchemaInfo {
  name: string;
  docType: string;
  docTitle: string;
  updatedAt: string;
  createdAt: string;
}

export interface SchemaStorage {
  save(name: string, schema: Record<string, unknown>): Promise<void>;
  load(name: string): Promise<Record<string, unknown>>;
  list(): Promise<SchemaInfo[]>;
  delete(name: string): Promise<void>;
  rename(oldName: string, newName: string): Promise<void>;
}

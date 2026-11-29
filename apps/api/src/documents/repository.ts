import { SpaceStore } from '../spaces/store.js';
import { Module } from '@nestjs/common';
import {
  defaultTemplates,
  type Document,
  type Template,
} from '@paperbird/schemas';
export interface Repository<T> {
  get(id: string): T | undefined;
  list(): T[];
  set(id: string, row: T): void;
  delete(id: string): void;
}
class MemoryRepository<T> implements Repository<T> {
  private rows = new Map<string, T>();
  get(id: string) {
    return this.rows.get(id);
  }
  list() {
    return [...this.rows.values()];
  }
  set(id: string, row: T) {
    this.rows.set(id, row);
  }
  delete(id: string) {
    this.rows.delete(id);
  }
}
export const DOCS = Symbol('documents'),
  TEMPLATES = Symbol('templates');
@Module({
  providers: [
    SpaceStore,
    { provide: DOCS, useFactory: () => new MemoryRepository<Document>() },
    {
      provide: TEMPLATES,
      useFactory: () => {
        const repo = new MemoryRepository<Template>();
        for (const t of defaultTemplates) repo.set(t.id, t);
        return repo;
      },
    },
  ],
  exports: [SpaceStore, DOCS, TEMPLATES],
})
export class RepositoryModule {}

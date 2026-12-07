import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { runRepositoryContract } from '../contract/repositoryContract';
import { openIndexedDbRepositories } from './openIndexedDbRepositories';

// Mỗi test một IDBFactory mới (DB trống, độc lập), chạy qua Dexie thật trên fake-indexeddb.
runRepositoryContract('indexeddb', async ({ now }) =>
  openIndexedDbRepositories({ indexedDB: new IDBFactory(), IDBKeyRange, now }),
);

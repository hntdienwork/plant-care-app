import { runRepositoryContract } from '../contract/repositoryContract';
import { createInMemoryRepositories } from './createInMemoryRepositories';

runRepositoryContract('in-memory', async ({ now }) => createInMemoryRepositories({ now }));

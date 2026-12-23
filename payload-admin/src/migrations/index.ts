import * as migration_20261223_164715_initial from './20261223_164715_initial';
import * as migration_20261223_203712_storage_fields from './20261223_203712_storage_fields';

export const migrations = [
  {
    up: migration_20261223_164715_initial.up,
    down: migration_20261223_164715_initial.down,
    name: '20261223_164715_initial',
  },
  {
    up: migration_20261223_203712_storage_fields.up,
    down: migration_20261223_203712_storage_fields.down,
    name: '20261223_203712_storage_fields'
  },
];

import * as migration_20261223_164715_initial from './20261223_164715_initial';

export const migrations = [
  {
    up: migration_20261223_164715_initial.up,
    down: migration_20261223_164715_initial.down,
    name: '20261223_164715_initial'
  },
];

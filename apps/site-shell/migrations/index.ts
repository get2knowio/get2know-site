import * as migration_20260702_235434_initial from './20260702_235434_initial';
import * as migration_20260706_011044_mcp from './20260706_011044_mcp';
import * as migration_20261030_023959_add_reset_password_requested_at from './20261030_023959_add_reset_password_requested_at';
import * as migration_20261117_180000_post_dates_noon_utc from './20261117_180000_post_dates_noon_utc';
import * as migration_20261228_162002_project_fields from './20261228_162002_project_fields';
import * as migration_20261229_014131_safe_announcing from './20261229_014131_safe_announcing';

export const migrations = [
  {
    up: migration_20260702_235434_initial.up,
    down: migration_20260702_235434_initial.down,
    name: '20260702_235434_initial',
  },
  {
    up: migration_20260706_011044_mcp.up,
    down: migration_20260706_011044_mcp.down,
    name: '20260706_011044_mcp',
  },
  {
    up: migration_20261030_023959_add_reset_password_requested_at.up,
    down: migration_20261030_023959_add_reset_password_requested_at.down,
    name: '20261030_023959_add_reset_password_requested_at',
  },
  {
    up: migration_20261117_180000_post_dates_noon_utc.up,
    down: migration_20261117_180000_post_dates_noon_utc.down,
    name: '20261117_180000_post_dates_noon_utc',
  },
  {
    up: migration_20261228_162002_project_fields.up,
    down: migration_20261228_162002_project_fields.down,
    name: '20261228_162002_project_fields',
  },
  {
    up: migration_20261229_014131_safe_announcing.up,
    down: migration_20261229_014131_safe_announcing.down,
    name: '20261229_014131_safe_announcing'
  },
];

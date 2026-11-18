// The rationalize theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in rationalize.settings.json and the generated rationalize.settings.ts;
// change them with `astryx experimental theme editor set rationalize ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {rationalizeSettings} from './rationalize.settings';

export const rationalizeTheme = defineTheme({
  extends: rationalizeSettings,
  name: 'rationalize',
  // TIME categories. Each one is a status colour the editor generates (success, warning, info, error),
  // so the matrix, badges, charts and banners all read one palette.
  localTokens: {
    '--invest': 'var(--color-success)',
    '--invest-soft': 'var(--color-success-muted)',
    '--tolerate': 'var(--color-warning)',
    '--tolerate-soft': 'var(--color-warning-muted)',
    '--migrate': 'var(--color-info)',
    '--migrate-soft': 'var(--color-info-muted)',
    '--eliminate': 'var(--color-error)',
    '--eliminate-soft': 'var(--color-error-muted)',
    // The same four on dark surfaces (landing hero, footer scene), which stay dark in light mode.
    '--invest-bright': '#6ee7a0',
    '--tolerate-bright': '#ffb86b',
    '--migrate-bright': '#93b4ff',
    '--eliminate-bright': '#ff8a80',
    '--threshold-bright': '#c9ced8',
  },
});

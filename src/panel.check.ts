import { defineCheck } from 'orca/testing'

export default defineCheck({
  day: { theme: 'light' },
  night: { theme: 'dark' },
  tools: { theme: 'dark', persisted: { plugin: { page: 'tools', toolsExpanded: true } } },
  toolsLight: { theme: 'light', persisted: { plugin: { page: 'tools', toolsExpanded: true } } },
  zhSoloDev: {
    theme: 'light',
    persisted: { plugin: { page: 'setup', preset: 'solo-dev-team', lang: 'zh-CN' } },
  },
  query: { theme: 'light', persisted: { plugin: { page: 'query' } } },
  example: { theme: 'dark', persisted: { plugin: { page: 'example' } } },
})

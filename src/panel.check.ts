import { defineCheck } from 'orca/testing'

export default defineCheck({
  day: { theme: 'light' },
  night: { theme: 'dark' },
  tools: { theme: 'dark', persisted: { plugin: { page: 'tools' } } },
  toolsLight: { theme: 'light', persisted: { plugin: { page: 'tools' } } },
  query: { theme: 'light', persisted: { plugin: { page: 'query' } } },
  example: { theme: 'dark', persisted: { plugin: { page: 'example' } } },
})

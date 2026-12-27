import { defineCheck } from 'orca/testing'

export default defineCheck({
  day: { theme: 'light' },
  night: { theme: 'dark' },
  setupCompact: { theme: 'light', persisted: { plugin: { toolsExpanded: false } } },
  query: { theme: 'light', persisted: { plugin: { page: 'query' } } },
  example: { theme: 'dark', persisted: { plugin: { page: 'example' } } },
})

import { agentId, ensure, type Agent } from './types.ts'

// Informational only. Never use this snapshot as a launch allowlist.
const documented: Record<string, string> = {
  claude: 'Claude Code',
  'claude-agent-teams': 'Claude Agent Teams',
  codex: 'Codex',
  muse: 'Muse Code',
  grok: 'Grok',
  copilot: 'GitHub Copilot CLI',
  opencode: 'OpenCode',
  pi: 'Pi',
  omp: 'OMP',
  'prime-agent': 'Prime Agent',
  antigravity: 'Antigravity',
  gemini: 'Gemini',
  ante: 'Ante',
  aider: 'Aider',
  goose: 'Goose',
  amp: 'Amp',
  kilo: 'Kilocode',
  kiro: 'Kiro',
  crush: 'Charm Crush',
  aug: 'Auggie',
  autohand: 'Autohand',
  cline: 'Cline',
  codebuddy: 'CodeBuddy',
  codebuff: 'Codebuff',
  freebuff: 'Freebuff',
  'command-code': 'Command Code',
  dsh: 'DeepSeek Harness',
  reasonix: 'Reasonix',
  zcode: 'ZCode',
  continue: 'Continue',
  cursor: 'Cursor CLI',
  devin: 'Devin',
  droid: 'Droid (Factory)',
  kimi: 'Kimi Code',
  'mistral-vibe': 'Mistral Vibe',
  'minimax-code': 'MiniMax',
  qoder: 'Qoder CLI',
  'qwen-code': 'Qwen Code',
  rovo: 'Rovo Dev',
  hermes: 'Hermes',
  openclaw: 'OpenClaw',
  trae: 'Trae',
}
const bundled = {
  opencode2: 'OpenCode 2',
  'qoder-cn': 'Qoder CLI CN',
  openclaude: 'OpenClaude',
  'mimo-code': 'MiMo Code',
  jcode: 'Jcode',
}
export function catalog() {
  return Object.entries({ ...documented, ...bundled }).map(([id, name]) => ({
    id,
    name,
    source: Object.hasOwn(documented, id) ? 'docs' : 'cli-1.4.322',
    modelSelection: id === 'dsh' ? 'chat-only' : id === 'kimi' ? 'provider-default' : 'not-probed',
  }))
}
export function parseAgents(envelope: any): Agent[] {
  ensure(envelope?.ok !== false, 'discovery_failed')
  const result = envelope?.result ?? envelope
  const rows = Array.isArray(result) ? result : result?.agents
  ensure(Array.isArray(rows), 'invalid_discovery')
  const seen = new Set<string>()
  return rows.map((a: any) => {
    const id = agentId.parse(a?.id)
    ensure(!seen.has(id), 'duplicate_agent_id')
    seen.add(id)
    const installed = a.installed !== false && a.enabled !== false
    const login =
      a.authenticated === false ||
      a.loggedIn === false ||
      a.requiresLogin === true ||
      ['required', 'unauthenticated', 'signed_out', 'not_logged_in'].includes(
        a.login ?? a.authStatus,
      )
        ? 'required'
        : a.authenticated === true
          ? 'authenticated'
          : 'unknown'
    return {
      id,
      name: typeof a.name === 'string' ? a.name.slice(0, 96) : id,
      default: a.default === true,
      installed,
      login,
      available:
        !installed || login === 'required' || a.available === false ? 'blocked' : 'candidate',
      channels: Array.isArray(a.channels)
        ? a.channels.filter((c: unknown) => typeof c === 'string')
        : undefined,
    }
  })
}

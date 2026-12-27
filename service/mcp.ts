import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { tools, type Name, Coordinator } from './core.ts'
import { ensure, safeError } from './types.ts'

export async function serve(core: Coordinator) {
  const mcp = new McpServer({ name: 'agent-team-coordinator', version: '0.1.0' })
  const text = (x: unknown, error = false) => ({
    content: [{ type: 'text' as const, text: JSON.stringify(x) }],
    isError: error,
  })
  for (const name of Object.keys(tools) as Name[]) {
    const [description, inputSchema] = tools[name]
    mcp.registerTool(
      name,
      { description, inputSchema: inputSchema as z.ZodObject<any> },
      async (args: unknown) => {
        try {
          return text(core.run(name, args))
        } catch (e) {
          return text({ code: safeError(e), fallback: 'prepare_handoff' }, true)
        }
      },
    )
  }
  mcp.registerTool(
    'prepare_handoff',
    {
      description:
        '无原生身份时，生成透明、未执行的工具参数，交原生总助理审查后用 call 接手。不能授权或派发。',
      inputSchema: z.strictObject({ tool: z.string().max(40), inputJSON: z.string().max(8192) }),
    },
    async ({ tool, inputJSON }) => {
      try {
        ensure(Object.hasOwn(tools, tool), 'unknown_tool')
        const input = tools[tool as Name][1].parse(JSON.parse(inputJSON))
        return text({
          executed: false,
          tool,
          input,
          action: 'Review then use native call; never paste as shell code',
        })
      } catch (e) {
        return text({ code: safeError(e) }, true)
      }
    },
  )
  await mcp.connect(new StdioServerTransport())
}

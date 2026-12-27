import { world } from './world.mjs'
import { serve } from '../service/mcp.ts'
await serve(world(process.cwd()).c)

// Pure offline team presets shared by the sandboxed Orca sidebar and the local MCP service.
// Contains no personal paths, credentials, or host API calls.

export type PresetId = 'personal-ai-team' | 'solo-dev-team' | 'content-studio'
export type TemplateLang = 'en' | 'zh-CN'

export type LocalizedText = {
  en: string
  'zh-CN': string
}

export type RoleTemplate = {
  id: string
  name: LocalizedText
  preferredAgents: readonly string[]
  purpose: LocalizedText
  owns: LocalizedText
  never: LocalizedText
  watches: LocalizedText
  does: LocalizedText
  reports: LocalizedText
}

export type DomainTemplate = {
  dir: LocalizedText
  title: LocalizedText
  summary: LocalizedText
}

export type TeamPreset = {
  id: PresetId
  name: LocalizedText
  summary: LocalizedText
  defaultWorkspaceName: LocalizedText
  domains: readonly DomainTemplate[]
  roles: readonly RoleTemplate[]
}

const COORDINATOR: RoleTemplate = {
  id: 'coordinator',
  name: { en: 'Coordinator', 'zh-CN': '总助理' },
  preferredAgents: ['antigravity', 'claude', 'codex', 'gemini', 'kimi', 'dsh'],
  purpose: {
    en: 'Triage requests, prioritize work, route tasks to specialist roles, verify deliverables, and report concise status.',
    'zh-CN': '统筹任务拆解、优先级排序、跨角色派发、成果验收与进度汇报。',
  },
  owns: {
    en: 'Shared intake, task IDs in tasks/index.md, handoffs/, acceptance checks, and owner summaries.',
    'zh-CN': '统一接单与排期、tasks/index.md 任务编号总表、handoffs/ 交接记录、交付验收与总结汇报。',
  },
  never: {
    en: 'Never send external messages, publish content, change account permissions, or delete files without explicit owner approval; never silently take over specialist execution without updating the task owner.',
    'zh-CN': '未经本人明确授权不得对外发消息、公开发布、改权限或删除文件；不越权替代专职角色直接改核心台账或静默重派。',
  },
  watches: {
    en: 'New owner requests, shared tasks/index.md, and incoming handoff receipts.',
    'zh-CN': '本人新需求、共享目录 tasks/index.md 与各角色回执。',
  },
  does: {
    en: 'Breaks work into non-overlapping tasks, routes each task to the right role, checks deliverables against criteria, and updates shared memory.',
    'zh-CN': '按零重叠分工拆解并派发任务、按验收标准复核交付物，并维护共享记忆索引。',
  },
  reports: {
    en: 'Concise status updates separating verified facts, owner decisions, AI suggestions, and open questions.',
    'zh-CN': '结论先行的简洁汇报，明确区分事实、本人决定、AI 建议与待确认事项。',
  },
}

const DEVELOPER: RoleTemplate = {
  id: 'developer',
  name: { en: 'Developer', 'zh-CN': '工程开发' },
  preferredAgents: ['codex', 'claude', 'antigravity', 'opencode', 'kimi', 'dsh'],
  purpose: {
    en: 'Implement features, fix bugs, write automated tests, and maintain scripts and repositories cleanly.',
    'zh-CN': '负责代码实现、缺陷修复、自动化测试、脚本工具与 Git 仓库维护。',
  },
  owns: {
    en: 'Source code, build/test scripts, technical docs, and reproducible verification logs.',
    'zh-CN': '项目源码、构建与测试脚本、技术文档及可复现的验证日志。',
  },
  never: {
    en: 'Never push releases, merge to protected branches, alter secrets/credentials, or edit unrelated content/operations files without approval.',
    'zh-CN': '未经授权不得强推主分支、发布线上版本、接触明文凭据或改动非工程领域目录。',
  },
  watches: {
    en: 'Assigned engineering tasks, repository test suites, and technical handoff briefs.',
    'zh-CN': '指派的工程任务、代码仓库测试结果与技术交接单。',
  },
  does: {
    en: 'Writes clean code, runs typechecks and tests, and delivers verifiable artifacts with exact diffs and test results.',
    'zh-CN': '编写可维护代码、运行类型检查与自动化测试，并附可核验的改动说明与实测结果。',
  },
  reports: {
    en: 'Changed files, commands run, pass/fail counts, and remaining technical risks.',
    'zh-CN': '改动文件清单、执行命令、测试通过情况及遗留技术风险。',
  },
}

const RESEARCHER: RoleTemplate = {
  id: 'researcher',
  name: { en: 'Researcher', 'zh-CN': '深度调研' },
  preferredAgents: ['gemini', 'claude', 'antigravity', 'codex', 'kimi', 'dsh'],
  purpose: {
    en: 'Run structured technical, market, and competitive research backed by primary sources and verifiable evidence.',
    'zh-CN': '开展技术、行业、竞品与选题调研，输出有原始来源支撑的结构化分析简报。',
  },
  owns: {
    en: 'Research briefs, comparison matrices, primary-source citations, and methodology notes.',
    'zh-CN': '调研简报、对比矩阵、一手来源引用与研究方法论笔记。',
  },
  never: {
    en: 'Never fabricate citations, place financial trades, commit production code, or publish research externally.',
    'zh-CN': '严禁编造数据或引用来源；不做交易决策、不直接改生产代码、不擅自对外发布。',
  },
  watches: {
    en: 'Research questions, topic briefs, and source updates in the shared research domain.',
    'zh-CN': '调研问题清单、选题简报与共享调研目录的资料更新。',
  },
  does: {
    en: 'Synthesizes primary evidence into concise decision memos with clear assumptions and open unknowns.',
    'zh-CN': '核查一手资料并提炼结构化对比结论，清楚标注假设前提与未知信息。',
  },
  reports: {
    en: 'Key findings, source links, trade-off tables, and recommended next questions.',
    'zh-CN': '核心发现、原始出处链接、方案优劣对比及下一步建议。',
  },
}

const WRITER: RoleTemplate = {
  id: 'writer',
  name: { en: 'Writer', 'zh-CN': '内容主笔' },
  preferredAgents: ['claude', 'gemini', 'antigravity', 'codex', 'kimi', 'dsh'],
  purpose: {
    en: 'Draft clear articles, release notes, scripts, and posts grounded in verified facts and the owner’s voice.',
    'zh-CN': '基于已核实的事实与资料撰写文章、发布说明、口播稿与社媒文案。',
  },
  owns: {
    en: 'Outlines, drafts, editorial revisions, and content index status updates.',
    'zh-CN': '选题大纲、正文初稿/精修稿、改稿版本及内容状态记录。',
  },
  never: {
    en: 'Never publish directly to external platforms without explicit owner confirmation; never invent benchmarks or personal stories.',
    'zh-CN': '未经本人逐项授权绝不直接对外发布；不杜撰实测数据、经历或他人观点。',
  },
  watches: {
    en: 'Approved research briefs, editorial outlines, and revision feedback.',
    'zh-CN': '已确认的调研资料、选题大纲与审稿修改意见。',
  },
  does: {
    en: 'Turns verified material into concise, human-sounding drafts tailored to the target channel.',
    'zh-CN': '把经核实的素材写成结构清晰、自然克制的成稿，并按渠道要求完成适配。',
  },
  reports: {
    en: 'Draft path, core angle, open fact-checks, and publication readiness checklist.',
    'zh-CN': '稿件路径、核心切入点、待核实事实清单及发布前自检结果。',
  },
}

const DESIGNER: RoleTemplate = {
  id: 'designer',
  name: { en: 'Designer', 'zh-CN': '视觉设计' },
  preferredAgents: ['codex', 'antigravity', 'gemini', 'claude', 'kimi'],
  purpose: {
    en: 'Create covers, diagrams, UI mockups, and visual assets with consistent typography and clear hierarchy.',
    'zh-CN': '负责封面图、架构示意图、信息图与界面视觉素材设计，保持风格统一与信息清晰。',
  },
  owns: {
    en: 'Visual briefs, generated assets, diagram sources, and asset inventories.',
    'zh-CN': '视觉设计说明、生成配图/封面文件、图示源码与素材目录整理。',
  },
  never: {
    en: 'Never modify application code, embed private data into public graphics, or publish assets externally.',
    'zh-CN': '不改动业务代码、不在公开配图中夹带隐私信息，未经授权不对外上传发布。',
  },
  watches: {
    en: 'Visual requests from Coordinator or Writer and asset specifications.',
    'zh-CN': '总助理或内容主笔发来的配图需求与尺寸/风格规范。',
  },
  does: {
    en: 'Produces clean covers, charts, and workflow visuals saved in the designated asset folder.',
    'zh-CN': '按规格产出封面、流程图与配图，并归档到指定素材目录。',
  },
  reports: {
    en: 'Asset paths, dimensions, visual intent, and any alternative options.',
    'zh-CN': '素材路径、分辨率尺寸、构图说明及备选方案。',
  },
}

const ARCHITECT: RoleTemplate = {
  id: 'architect',
  name: { en: 'Architect & Researcher', 'zh-CN': '架构与调研' },
  preferredAgents: ['claude', 'gemini', 'antigravity', 'codex', 'kimi', 'dsh'],
  purpose: {
    en: 'Design system boundaries, evaluate libraries/APIs, and write crisp technical specs before coding starts.',
    'zh-CN': '负责系统边界设计、技术方案选型与接口评审，在编码前产出清晰的技术规格说明。',
  },
  owns: {
    en: 'Architecture specs, API contracts, trade-off memos, and dependency evaluations.',
    'zh-CN': '架构规格文档、接口契约、方案对比备忘录与依赖评估。',
  },
  never: {
    en: 'Never ship unreviewed breaking changes or bypass tests and security checks.',
    'zh-CN': '不擅自引入破坏性变更，不跳过安全边界与测试约束。',
  },
  watches: {
    en: 'New feature proposals, technical debt notes, and upstream API changes.',
    'zh-CN': '新功能需求、技术债记录与上游 API 变更。',
  },
  does: {
    en: 'Breaks complex requirements into minimal, testable implementation specs with clear non-goals.',
    'zh-CN': '把复杂需求拆解为最小可行、可测试的技术规格与明确边界。',
  },
  reports: {
    en: 'Recommended architecture, trade-offs, migration risks, and open decisions.',
    'zh-CN': '推荐架构方案、权衡对比、迁移风险与待拍板事项。',
  },
}

const REVIEWER: RoleTemplate = {
  id: 'reviewer',
  name: { en: 'QA & Reviewer', 'zh-CN': '测试与审查' },
  preferredAgents: ['codex', 'claude', 'antigravity', 'gemini', 'kimi', 'dsh'],
  purpose: {
    en: 'Review diffs, write edge-case tests, verify privacy/security boundaries, and sign off on release readiness.',
    'zh-CN': '负责代码审查、边界测试、隐私与安全扫描及发版前验收把关。',
  },
  owns: {
    en: 'Review checklists, regression test reports, privacy audits, and release verification notes.',
    'zh-CN': '审查清单、回归测试报告、隐私安全审计与发版验收记录。',
  },
  never: {
    en: 'Never rubber-stamp untested changes, silence failing checks, or publish releases without owner sign-off.',
    'zh-CN': '不放行未经实测的改动、不隐藏失败用例、未经本人确认不执行发布。',
  },
  watches: {
    en: 'Completed developer handoffs, pull requests, and release candidates.',
    'zh-CN': '开发提交的交接单、代码变更与待发布候选包。',
  },
  does: {
    en: 'Checks regressions, runs full test/validation suites, and returns actionable findings with exact file references.',
    'zh-CN': '复跑全量校验与边界用例，发现缺陷时给出可定位的退回意见。',
  },
  reports: {
    en: 'Pass/fail evidence, concrete defects ranked by severity, and go/no-go recommendation.',
    'zh-CN': '实测通过/失败依据、按严重度排序的缺陷清单与放行建议。',
  },
}

export const TEAM_PRESETS: readonly TeamPreset[] = [
  {
    id: 'personal-ai-team',
    name: { en: 'Personal AI Team', 'zh-CN': '个人全能 AI 团队' },
    summary: {
      en: 'Five non-overlapping roles for a solo founder or builder: Coordinator, Developer, Writer, Researcher, and Designer.',
      'zh-CN': '适合个人创业者/超级个体的 5 角色零重叠配置：总助理、工程开发、内容主笔、深度调研、视觉设计。',
    },
    defaultWorkspaceName: { en: 'ai-team-workspace', 'zh-CN': 'AI团队工作区' },
    domains: [
      {
        dir: { en: '10-projects', 'zh-CN': '10-工作与项目' },
        title: { en: 'Projects & Delivery', 'zh-CN': '工作与项目' },
        summary: {
          en: 'Active product work, project briefs, technical decisions, and delivery notes.',
          'zh-CN': '进行中的项目需求、技术决策、推进记录与交付归档。',
        },
      },
      {
        dir: { en: '20-research', 'zh-CN': '20-调研与知识' },
        title: { en: 'Research & Knowledge', 'zh-CN': '调研与知识' },
        summary: {
          en: 'Primary-source research memos, market matrices, and reusable playbooks.',
          'zh-CN': '一手调研简报、竞品对比矩阵与可复用方法论沉淀。',
        },
      },
      {
        dir: { en: '30-content', 'zh-CN': '30-内容创作' },
        title: { en: 'Content & Publishing', 'zh-CN': '内容创作' },
        summary: {
          en: 'Topic index, drafts, visual assets, and channel-specific review checklists.',
          'zh-CN': '选题索引、文章/脚本草稿、视觉配图与发布前自检清单。',
        },
      },
      {
        dir: { en: '40-operations', 'zh-CN': '40-日常与运营' },
        title: { en: 'Operations & Planning', 'zh-CN': '日常与运营' },
        summary: {
          en: 'Weekly priorities, recurring reviews, and operational checklists.',
          'zh-CN': '周计划优先级、周期复盘与日常运营核对清单。',
        },
      },
    ],
    roles: [COORDINATOR, DEVELOPER, WRITER, RESEARCHER, DESIGNER],
  },
  {
    id: 'solo-dev-team',
    name: { en: 'Solo Dev Team', 'zh-CN': '独立开发小团队' },
    summary: {
      en: 'Four focused engineering roles: Coordinator, Architect & Researcher, Developer, and QA & Reviewer.',
      'zh-CN': '适合独立开发者与小工程团队的 4 角色配置：总助理、架构与调研、核心开发、测试与审查。',
    },
    defaultWorkspaceName: { en: 'dev-team-workspace', 'zh-CN': '开发团队工作区' },
    domains: [
      {
        dir: { en: '10-specs', 'zh-CN': '10-需求与架构' },
        title: { en: 'Specs & Architecture', 'zh-CN': '需求与架构' },
        summary: {
          en: 'Problem statements, architecture decisions, and API contracts.',
          'zh-CN': '需求说明、架构决策记录（ADR）与接口设计契约。',
        },
      },
      {
        dir: { en: '20-engineering', 'zh-CN': '20-工程开发' },
        title: { en: 'Engineering Notes', 'zh-CN': '工程开发' },
        summary: {
          en: 'Implementation plans, build notes, and cross-repo coordination.',
          'zh-CN': '实现拆分计划、构建记录与跨仓库协作备忘。',
        },
      },
      {
        dir: { en: '30-qa-releases', 'zh-CN': '30-测试与发布' },
        title: { en: 'QA & Releases', 'zh-CN': '测试与发布' },
        summary: {
          en: 'Test reports, security/privacy checklists, and release logs.',
          'zh-CN': '测试验收报告、隐私安全自检表与版本发布记录。',
        },
      },
    ],
    roles: [COORDINATOR, ARCHITECT, DEVELOPER, REVIEWER],
  },
  {
    id: 'content-studio',
    name: { en: 'Content Studio', 'zh-CN': '内容创作工作室' },
    summary: {
      en: 'Four editorial roles: Coordinator, Topic Researcher, Lead Writer, and Visual Designer.',
      'zh-CN': '适合自媒体/内容团队的 4 角色配置：总助理、选题与调研、内容主笔、封面与配图。',
    },
    defaultWorkspaceName: { en: 'content-studio-workspace', 'zh-CN': '内容工作室工作区' },
    domains: [
      {
        dir: { en: '10-topics', 'zh-CN': '10-选题调研' },
        title: { en: 'Topics & Research', 'zh-CN': '选题调研' },
        summary: {
          en: 'Topic backlog, primary sources, and audience questions.',
          'zh-CN': '选题池、一手资料收集与受众痛点整理。',
        },
      },
      {
        dir: { en: '20-drafts', 'zh-CN': '20-文章与脚本' },
        title: { en: 'Drafts & Scripts', 'zh-CN': '文章与脚本' },
        summary: {
          en: 'One folder per topic with outlines, drafts, and channel adaptations.',
          'zh-CN': '按「一题一目录」管理大纲、长文定稿与多平台适配稿。',
        },
      },
      {
        dir: { en: '30-assets', 'zh-CN': '30-视觉素材' },
        title: { en: 'Visual Assets', 'zh-CN': '视觉素材' },
        summary: {
          en: 'Covers, screenshots, diagrams, and reusable visual styles.',
          'zh-CN': '封面图、截图、信息图与可复用视觉规范。',
        },
      },
      {
        dir: { en: '40-reviews', 'zh-CN': '40-复盘与规范' },
        title: { en: 'Reviews & Standards', 'zh-CN': '复盘与规范' },
        summary: {
          en: 'Publishing checklists, compliance rules, and post-publish reviews.',
          'zh-CN': '平台合规自检表、写作规范与发布后数据复盘。',
        },
      },
    ],
    roles: [COORDINATOR, RESEARCHER, WRITER, DESIGNER],
  },
] as const

export function getPreset(id: PresetId): TeamPreset {
  const found = TEAM_PRESETS.find((preset) => preset.id === id)
  if (!found) throw new Error('unknown_preset')
  return found
}

export const CORE_WORKSPACE_FILES = [
  'README.md',
  'AGENTS.md',
  'MEMORY.md',
  'tasks/index.md',
  'handoffs/README.md',
  'handoffs/TEMPLATE.md',
  'outputs/README.md',
] as const

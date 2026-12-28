// This is an offline reference. It never connects to a server or invokes a tool.
export const toolGroups = [
  {
    title: 'Set up your AI team',
    entries: [
      ['recommend_team', 'Scan installed Orca agents and recommend a non-overlapping team.'],
      [
        'scaffold_team_workspace',
        'Preview or create shared AGENTS.md, MEMORY.md, handoffs/ and SOUL.md drafts.',
      ],
      [
        'propose_team_bots',
        'Prepare or open native Orca Create-bot approval cards for core roles.',
      ],
    ],
  },
  {
    title: 'Verify session and plan',
    entries: [
      ['check_environment', 'Check the runtime and coordinator identity.'],
      ['discover_agents', 'Find workspace agents or browse the offline catalog.'],
      ['create_task', 'Set the goal, acceptance criteria and output path.'],
      ['plan_task', 'Choose a role, agent and channel for this round.'],
    ],
  },
  {
    title: 'Confirm the handoff',
    entries: [
      ['request_dispatch', 'Lock the plan for approval without sending it.'],
      ['reconcile', 'Check whether a timed-out request went through.'],
      ['register_receipt', 'Verify receipt against Orca’s records.'],
    ],
  },
  {
    title: 'Review the delivery',
    entries: [
      ['register_delivery', 'Verify the delivery and record the file’s SHA-256.'],
      ['return_task', 'Request a revision under the same task ID.'],
      ['accept_task', 'Accept the file only if it matches the reviewed copy.'],
    ],
  },
  {
    title: 'Track progress and share',
    entries: [
      ['task_status', 'Check the current stage, round and evidence.'],
      ['task_summary', 'See what’s pending and verify the accepted file.'],
      ['task_history', 'Read up to 100 events per page across all rounds.'],
      ['prepare_handoff', 'Validate a request for review without running it.'],
    ],
  },
] as const

---
name: create-skill
description: 'Create high-quality SKILL.md files from conversation workflows. Use for extracting reusable methods, defining decision points, and producing validated workspace-ready skills.'
argument-hint: 'Describe the workflow to package as a skill, target scope, and depth.'
---

# Create Skill

## What This Skill Produces
- A complete SKILL.md file with valid frontmatter and actionable workflow steps.
- A reusable procedure with branching logic and quality checks.
- A short handoff summary with example prompts to test the skill.

## When to Use
- You want to turn a repeated chat workflow into a reusable skill.
- You need a project-scoped skill in .github/skills/<name>/SKILL.md.
- You need to improve skill discoverability with keyword-rich descriptions.

## Inputs
- Conversation history or process notes.
- Intended outcome of the skill.
- Scope choice: workspace or personal.
- Depth choice: quick checklist or full workflow.

## Procedure
1. Define objective and scope.
- Confirm what artifact the skill should produce.
- Confirm location.
Workspace: .github/skills/<name>/SKILL.md
Personal: ~/.copilot/skills/<name>/SKILL.md

2. Extract reusable workflow from context.
- Identify repeatable steps (not one-off details).
- Capture decision points as if/then branches.
- Capture explicit completion checks.

3. Choose skill metadata.
- Pick a folder-safe name: lowercase letters, numbers, hyphens.
- Ensure folder name matches frontmatter name exactly.
- Write a description that includes trigger words users will naturally type.

4. Draft frontmatter.
- Required fields:
  - name
  - description
- Optional fields to include when useful:
  - argument-hint
  - user-invocable
  - disable-model-invocation

5. Draft body with operational clarity.
- Include: purpose, when to use, required inputs, numbered procedure.
- Include concrete branching logic:
  - If workflow is clear, draft directly.
  - If workflow is incomplete, ask focused clarifying questions.
- Include completion criteria that can be verified.

6. Save draft and run validation pass.
- Check YAML formatting and quoting.
- Check name and folder match.
- Check description quality (specific, keyword-rich, under size limits).
- Check body is concise and executable.

7. Identify weak spots and iterate with user.
- Ask about missing decision rules, edge cases, and outputs.
- Apply revisions.

8. Finalize and hand off.
- Summarize what the skill now produces.
- Provide 3-5 example slash prompts to invoke it.
- Suggest the next related customization to create.

## Decision Branches
- If no clear workflow emerges from prior context:
  - Ask:
    - What outcome should this skill produce?
    - Workspace-scoped or personal?
    - Quick checklist or full multi-step workflow?
- If user requests team sharing:
  - Prefer workspace scope under .github/skills.
- If task is single-shot with variable inputs:
  - Consider a prompt file instead of a skill.

## Completion Checks
- SKILL.md exists at the selected scope.
- Frontmatter is valid and description is specific.
- Name matches folder exactly.
- Procedure includes at least one decision branch and one verification step.
- User has example prompts to try immediately.

## Example Prompts
- /create-skill Build a skill for API bug triage with severity-based branching.
- /create-skill Turn our PR review checklist into a reusable workflow skill.
- /create-skill Create a workspace skill for release readiness checks.
- /create-skill Package our incident postmortem flow as a skill.

## Related Next Customizations
- Add a companion prompt for one-shot skill scaffolding.
- Add workspace instructions that define default quality gates for all skills.
- Add a review skill focused on validating existing SKILL.md files.
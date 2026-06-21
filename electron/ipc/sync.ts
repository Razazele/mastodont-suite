import { ipcMain } from 'electron'
import { getGitHubToken } from './auth'
import { boardQueries, columnQueries, taskQueries } from '../db/queries'
import { getDb } from '../db/schema'

const GITHUB_API = 'https://api.github.com'
const GITHUB_GRAPHQL = 'https://api.github.com/graphql'

async function ghFetch(token: string, path: string, options: RequestInit = {}) {
  const res = await fetch(`${GITHUB_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  })
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${res.statusText}`)
  return res.json()
}

async function ghGraphQL(token: string, query: string, variables: Record<string, unknown> = {}) {
  const res = await fetch(GITHUB_GRAPHQL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL error: ${res.status}`)
  return res.json()
}

export function registerSyncHandlers() {
  // List user repos
  ipcMain.handle('sync:listUserRepos', async () => {
    const token = getGitHubToken()
    if (!token) throw new Error('Not authenticated with GitHub')
    const repos = await ghFetch(token, '/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator')
    return (repos as Array<{ full_name: string; name: string; private: boolean }>).map((r) => ({
      fullName: r.full_name,
      name: r.name,
      private: r.private,
    }))
  })

  // Push board tasks → GitHub Issues
  ipcMain.handle('sync:toGitHub', async (_e, boardId: number, repoFullName: string) => {
    const token = getGitHubToken()
    if (!token) throw new Error('Not authenticated with GitHub')

    const tasks = taskQueries.getByBoard(boardId)
    const db = getDb()
    const results = { created: 0, updated: 0, errors: 0 }

    for (const task of tasks) {
      try {
        const priorityLabel = `priority:${task.priority}`
        const labels = [
          priorityLabel,
          ...(task.labels?.map((l) => l.name) ?? []),
        ]

        if (task.github_issue_number) {
          // Update existing issue
          await ghFetch(token, `/repos/${repoFullName}/issues/${task.github_issue_number}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title: task.title,
              body: task.description,
              labels,
            }),
          })
          results.updated++
        } else {
          // Create new issue
          const issue = await ghFetch(token, `/repos/${repoFullName}/issues`, {
            method: 'POST',
            body: JSON.stringify({
              title: task.title,
              body: task.description,
              labels,
            }),
          }) as { number: number; html_url: string }

          // Save issue reference
          db.prepare(`UPDATE tasks SET github_issue_number = ?, github_issue_url = ?, updated_at = datetime('now') WHERE id = ?`)
            .run(issue.number, issue.html_url, task.id)
          results.created++
        }

        // Log sync
        db.prepare(`INSERT INTO sync_log (entity_type, entity_id, action, provider, status) VALUES ('task', ?, ?, 'github', 'success')`)
          .run(task.id, task.github_issue_number ? 'update' : 'create')
      } catch (err) {
        results.errors++
        db.prepare(`INSERT INTO sync_log (entity_type, entity_id, action, provider, status, error) VALUES ('task', ?, 'push', 'github', 'error', ?)`)
          .run(task.id, err instanceof Error ? err.message : 'Unknown error')
      }
    }

    // Save repo association
    boardQueries.update(boardId, { github_repo: repoFullName } as Parameters<typeof boardQueries.update>[1])

    return results
  })

  // Pull GitHub Issues → local tasks
  ipcMain.handle('sync:fromGitHub', async (_e, boardId: number, repoFullName: string) => {
    const token = getGitHubToken()
    if (!token) throw new Error('Not authenticated with GitHub')

    const issues = await ghFetch(token, `/repos/${repoFullName}/issues?state=open&per_page=100`) as Array<{
      number: number
      title: string
      body: string | null
      html_url: string
      labels: Array<{ name: string }>
    }>

    const db = getDb()
    const columns = columnQueries.getByBoard(boardId)
    const defaultColumn = columns.find((c) => c.name === 'Backlog') ?? columns[0]
    if (!defaultColumn) throw new Error('No columns found on board')

    const results = { imported: 0, skipped: 0 }

    for (const issue of issues) {
      // Check if already synced
      const existing = db
        .prepare('SELECT id FROM tasks WHERE github_issue_number = ?')
        .get(issue.number)

      if (existing) {
        results.skipped++
        continue
      }

      taskQueries.create({
        columnId: defaultColumn.id,
        title: issue.title,
        description: issue.body ?? '',
        priority: 'medium',
      })

      // Update with github data
      const newTask = db.prepare('SELECT id FROM tasks ORDER BY id DESC LIMIT 1').get() as { id: number }
      db.prepare(`UPDATE tasks SET github_issue_number = ?, github_issue_url = ? WHERE id = ?`)
        .run(issue.number, issue.html_url, newTask.id)

      results.imported++
    }

    boardQueries.update(boardId, { github_repo: repoFullName } as Parameters<typeof boardQueries.update>[1])

    return results
  })

  // Get sync status
  ipcMain.handle('sync:getStatus', () => {
    const db = getDb()
    const recent = db.prepare(`
      SELECT * FROM sync_log ORDER BY synced_at DESC LIMIT 20
    `).all()
    return recent
  })
}

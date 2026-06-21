import { BrowserWindow, ipcMain, shell, safeStorage } from 'electron'
import { getDb } from '../db/schema'

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize'
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token'
const GITHUB_API_URL = 'https://api.github.com'

interface AuthToken {
  provider: string
  encrypted_token: Buffer
  user_login: string | null
  user_name: string | null
  user_avatar: string | null
}

export function registerAuthHandlers(mainWindow: BrowserWindow | null) {
  ipcMain.handle('auth:loginGitHub', async () => {
    const clientId = process.env.VITE_GITHUB_CLIENT_ID
    if (!clientId) {
      throw new Error('GitHub Client ID not configured. Please set VITE_GITHUB_CLIENT_ID in your .env file.')
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: 'mastodont://callback',
      scope: 'repo project read:user',
    })

    const authUrl = `${GITHUB_AUTHORIZE_URL}?${params.toString()}`

    // Open system browser for auth
    shell.openExternal(authUrl)

    // Return — the actual token exchange happens when the deep link callback fires
    return { status: 'pending', message: 'Browser opened for GitHub authentication' }
  })

  // Handle the OAuth callback from the deep link
  ipcMain.handle('auth:handleCallback', async (_event, callbackUrl: string) => {
    try {
      const url = new URL(callbackUrl)
      const code = url.searchParams.get('code')
      if (!code) throw new Error('No authorization code received')

      const clientId = process.env.VITE_GITHUB_CLIENT_ID
      const clientSecret = process.env.GITHUB_CLIENT_SECRET
      if (!clientId || !clientSecret) {
        throw new Error('GitHub OAuth credentials not configured')
      }

      // Exchange code for token in main process (never renderer)
      const response = await fetch(GITHUB_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: 'mastodont://callback',
        }),
      })

      const tokenData = await response.json() as { access_token?: string; error?: string }
      if (tokenData.error || !tokenData.access_token) {
        throw new Error(tokenData.error ?? 'Failed to get access token')
      }

      // Fetch user info
      const userResponse = await fetch(`${GITHUB_API_URL}/user`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      })
      const user = await userResponse.json() as {
        login: string
        name: string | null
        avatar_url: string
      }

      // Encrypt and store token
      const encryptedToken = safeStorage.encryptString(tokenData.access_token)
      const db = getDb()
      db.prepare(`
        INSERT OR REPLACE INTO auth_tokens (provider, encrypted_token, user_login, user_name, user_avatar, updated_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
      `).run('github', encryptedToken, user.login, user.name, user.avatar_url)

      const userData = { login: user.login, name: user.name, avatar: user.avatar_url }

      // Notify renderer that auth is complete
      mainWindow?.webContents.send('auth:success', { provider: 'github', user: userData })

      return { success: true, user: userData }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      mainWindow?.webContents.send('auth:error', { provider: 'github', error: message })
      throw err
    }
  })

  ipcMain.handle('auth:getUser', () => {
    const row = getDb()
      .prepare('SELECT * FROM auth_tokens WHERE provider = ?')
      .get('github') as AuthToken | undefined
    if (!row) return null
    return {
      provider: 'github',
      login: row.user_login,
      name: row.user_name,
      avatar: row.user_avatar,
    }
  })

  ipcMain.handle('auth:logout', () => {
    getDb().prepare('DELETE FROM auth_tokens WHERE provider = ?').run('github')
    return { success: true }
  })
}

export function getGitHubToken(): string | null {
  const row = getDb()
    .prepare('SELECT encrypted_token FROM auth_tokens WHERE provider = ?')
    .get('github') as { encrypted_token: Buffer } | undefined
  if (!row) return null
  return safeStorage.decryptString(row.encrypted_token)
}

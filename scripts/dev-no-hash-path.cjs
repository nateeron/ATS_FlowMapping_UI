/**
 * Run Vite from a path that does not contain "#" so the dev server works.
 * On Windows: creates a directory junction so Vite's cwd has no #.
 */
const path = require('path')
const fs = require('fs')
const os = require('os')
const { spawn } = require('child_process')

const projectDir = process.cwd()
const isWindows = process.platform === 'win32'
const linkDir = path.join(
  process.env.LOCALAPPDATA || process.env.TEMP || os.tmpdir(),
  'ATS_FlowMapping_UI'
)

if (isWindows && projectDir.includes('#')) {
  if (!fs.existsSync(linkDir)) {
    try {
      fs.mkdirSync(path.dirname(linkDir), { recursive: true })
      fs.symlink(projectDir, linkDir, 'junction')
      console.log('Created junction:', linkDir, '->', projectDir)
    } catch (err) {
      console.error('Failed to create junction:', err.message)
      console.error('Run "npm run dev" from a folder whose path does NOT contain #')
      process.exit(1)
    }
  }
  process.chdir(linkDir)
}

const child = spawn('npx', ['vite'], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: true,
})
child.on('exit', (code) => process.exit(code != null ? code : 0))

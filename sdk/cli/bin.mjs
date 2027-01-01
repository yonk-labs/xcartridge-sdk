#!/usr/bin/env node
import { fileURLToPath } from 'node:url'
import 'tsx'
const { sdkCommand } = await import('./main.ts')
try {
  const result = sdkCommand(process.argv.slice(2), fileURLToPath(new URL('../../', import.meta.url)), process.env.XCARTRIDGE_COMMAND || undefined)
  console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2))
  if (result.metricGate === false || result.conforms === false) process.exitCode = 1
} catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 2 }

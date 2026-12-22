/**
 * The audio bar stays on screen while a dialog is open. If it stacks at or
 * above the dialog layer it covers the bottom of the form and any select menu
 * that opens downward.
 */
import { describe, expect, it } from "vitest"
import { readFileSync } from "fs"
import path from "path"

const ROOT = path.resolve(__dirname, "../..")

function layers(file: string): number[] {
  const src = readFileSync(path.join(ROOT, file), "utf8")
  return [...src.matchAll(/(?<![\w-])z-(?:\[(\d+)\]|(\d+))(?![\w-])/g)].map(m => Number(m[1] ?? m[2]))
}

describe("audio bar layering", () => {
  const bar = layers("components/features/global-audio-player-bar.tsx")

  it.each(["dialog", "alert-dialog", "sheet", "select"])("sits below %s", name => {
    const overlay = layers(`components/ui/${name}.tsx`)
    expect(bar.length).toBeGreaterThan(0)
    expect(overlay.length).toBeGreaterThan(0)
    expect(Math.max(...bar)).toBeLessThan(Math.min(...overlay))
  })
})

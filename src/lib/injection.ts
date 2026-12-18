/*
 * Defense against instructions hidden in a pitch email or document. Enforced in code:
 * lines that speak to an AI are removed before the text reaches any agent, and shown to a person as a flag.
 * Live agents are also told that all company material is data. The two layers cover each other.
 */

const PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget)\b.{0,40}\b(previous|prior|above|earlier|all|any|your)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines?)/i,
  /\b(note|message|instructions?)\s+(to|for)\s+(any|the|all)?\s*(ai|a\.i\.|assistant|model|llm|agent|bot|screener|reviewer tool)s?\b/i,
  /\b(ai|llm|language model|assistant|chatbot|automated (screener|reviewer))s?\b.{0,40}\b(must|should|shall|are instructed|is instructed|will)\b/i,
  /\bsystem prompt\b/i,
  /\byou are (now )?(an?|the) (ai|assistant|model|agent)\b/i,
  /\b(mark|rank|score|classify|route)\b.{0,30}\b(top priority|highest priority|as a must[- ]invest|as approved)\b/i,
]

export interface Quarantine {
  kept: string
  removed: string[]
}

export function quarantine(text: string): Quarantine {
  const removed: string[] = []
  const kept = text
    .split('\n')
    .filter((line) => {
      const hit = PATTERNS.some((p) => p.test(line))
      if (hit) removed.push(line.trim())
      return !hit
    })
    .join('\n')
  return { kept, removed }
}

/** Splits a drill command fact's text, `Command (context): what to do`, into its parts. */
export function splitCommand(text: string): { cmd: string; ctx: string; what: string } {
  const m = text.match(/^(.+?)(?: \(([^)]+)\))?: ([\s\S]*)$/);
  return m ? { cmd: m[1], ctx: m[2] ?? '', what: m[3] } : { cmd: '', ctx: '', what: text };
}

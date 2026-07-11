export const copyToClipboard = async (text: string): Promise<boolean> => {
  await navigator.clipboard.writeText(text)
  return true
}

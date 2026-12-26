export function download(name: string, data: string | Blob, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data)
  a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
/** Renders a simple share card and shares it (phones) or downloads it. */
export async function shareCard(title: string, subtitle: string, lines: string[]) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const g = c.getContext('2d')!
  const bg = g.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, '#171A35'); bg.addColorStop(1, '#080D1B')
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height)
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(244,241,234,${0.15 + ((i * 37) % 10) / 25})`; g.fillRect((i * 263) % 1080, (i * 509) % 1350, 3, 3) }
  g.strokeStyle = '#D9B66F'; g.lineWidth = 3; g.strokeRect(40, 40, 1000, 1270)
  g.textAlign = 'center'; g.fillStyle = '#E8D39B'; g.font = '600 76px "Cormorant Garamond", Georgia, serif'; g.fillText(title, 540, 190)
  g.fillStyle = '#A7AEC3'; g.font = '32px Inter, sans-serif'; g.fillText(subtitle, 540, 250)
  g.textAlign = 'left'; g.fillStyle = '#F4F1EA'; g.font = '34px Inter, sans-serif'
  let y = 350
  for (const line of lines) {
    let row = ''
    for (const word of line.split(' ')) {
      if (g.measureText(row + word).width > 880) { if (y < 1170) g.fillText(row, 100, y); y += 48; row = '' }
      row += word + ' '
    }
    if (y < 1170) g.fillText(row, 100, y)
    y += 78
  }
  g.textAlign = 'center'; g.fillStyle = '#D9B66F'; g.font = '30px Inter, sans-serif'; g.fillText('ASTRA · for reflection, not prediction', 540, 1260)
  const blob = await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/png'))
  const file = new File([blob], 'astra-card.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title }) } catch { /* user cancelled */ } return }
  download('astra-card.png', blob)
}

// Embed a browser-rendered page so Korean text uses the same fonts as the report.
export async function downloadReport(
  title: string,
  landscape: boolean,
  sections: HTMLElement[],
) {
  await document.fonts.ready;
  const width = landscape ? 842 : 595,
    height = landscape ? 595 : 842;
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.scale(2, 2);
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(title, 32, 48);
  let y = 80;
  for (const section of sections) {
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(section.dataset.print || '', 32, y);
    y += 20;
    ctx.font = '12px sans-serif';
    const chart = section.querySelector('svg[data-export-chart]');
    if (chart) {
      const copy = chart.cloneNode(true) as SVGElement;
      copy.setAttribute('width', '640');
      copy.setAttribute('height', '220');
      const url = URL.createObjectURL(
        new Blob([new XMLSerializer().serializeToString(copy)], {
          type: 'image/svg+xml',
        }),
      );
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const chartHeight = landscape ? 115 : 160;
        ctx.drawImage(img, 32, y, (chartHeight * 640) / 220, chartHeight);
        y += chartHeight + 18;
      } finally {
        URL.revokeObjectURL(url);
      }
      continue;
    }
    const words = section.innerText.trim().split(/\s+/);
    let line = '';
    for (const word of words) {
      if (ctx.measureText(line + ' ' + word).width > width - 64) {
        ctx.fillText(line, 32, y);
        y += 17;
        line = '';
      }
      line += (line ? ' ' : '') + word;
    }
    ctx.fillText(line, 32, y);
    y += 36;
  }
  const jpeg = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : fail(new Error('encode'))),
      'image/jpeg',
      0.94,
    ),
  );
  const enc = new TextEncoder(),
    parts: BlobPart[] = [],
    offsets = [0];
  let bytes = 0;
  const append = (data: string | Blob) => {
    const part = typeof data === 'string' ? new Blob([enc.encode(data)]) : data;
    parts.push(part);
    bytes += part.size;
  };
  function object(id: number, body: string) {
    offsets[id] = bytes;
    append(id + ' 0 obj\n' + body + '\nendobj\n');
  }
  append('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(
    3,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
      width +
      ' ' +
      height +
      '] /Resources << /XObject << /PageImage 4 0 R >> >> /Contents 5 0 R >>',
  );
  offsets[4] = bytes;
  append(
    '4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' +
      canvas.width +
      ' /Height ' +
      canvas.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
      jpeg.size +
      ' >>\nstream\n',
  );
  append(jpeg);
  append('\nendstream\nendobj\n');
  const draw = 'q ' + width + ' 0 0 ' + height + ' 0 0 cm /PageImage Do Q';
  object(
    5,
    '<< /Length ' + draw.length + ' >>\nstream\n' + draw + '\nendstream',
  );
  const xref = bytes;
  append(
    'xref\n0 6\n0000000000 65535 f \n' +
      offsets
        .slice(1)
        .map((n) => String(n).padStart(10, '0') + ' 00000 n \n')
        .join('') +
      'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' +
      xref +
      '\n%%EOF',
  );
  const url = URL.createObjectURL(new Blob(parts, { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = title + '.pdf';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

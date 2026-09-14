import fitz
from pathlib import Path

pdf_path = Path('.agents/outputs/resp-2026.pdf')
out_dir = Path('.agents/outputs/resp-2026-pages')
out_dir.mkdir(parents=True, exist_ok=True)
doc = fitz.open(pdf_path)
print(f'pages={doc.page_count}')
print(f'metadata={doc.metadata}')
for i, page in enumerate(doc):
    pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
    path = out_dir / f'page-{i+1:02d}.png'
    pix.save(path)
    text = page.get_text('text')
    print(f'page={i+1} chars={len(text)} text={text[:500].replace(chr(10), " | ")}')

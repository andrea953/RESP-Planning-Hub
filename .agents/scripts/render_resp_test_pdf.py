from pathlib import Path

import fitz


pdf_path = Path("attached_assets/TEST_RESP_1790024346354.pdf")
output_dir = Path(".agents/outputs/resp-test-pdf")
output_dir.mkdir(parents=True, exist_ok=True)

document = fitz.open(pdf_path)
for page_number in (3, 4):
    page = document[page_number]
    pixmap = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
    pixmap.save(output_dir / f"page-{page_number + 1}.png")

print(f"Rendered pages 4-5 to {output_dir}")
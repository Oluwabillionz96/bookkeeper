export type PdfExport = {
  buffer: Uint8Array;
  filename: string;
};

export function createPdfResponse({ buffer, filename }: PdfExport) {
  return new Response(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function pdfErrorResponse(status: number, error: string) {
  return Response.json({ error }, { status });
}

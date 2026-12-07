import { documentPdfResponse } from "@/lib/pdf/pdf-response";

export async function GET(request: Request, ctx: RouteContext<"/factures/[id]/pdf">) {
  const { id } = await ctx.params;
  return documentPdfResponse(request, "INVOICE", id);
}

import { documentPdfResponse } from "@/lib/pdf/pdf-response";

export async function GET(request: Request, ctx: RouteContext<"/devis/[id]/pdf">) {
  const { id } = await ctx.params;
  return documentPdfResponse(request, "QUOTE", id);
}

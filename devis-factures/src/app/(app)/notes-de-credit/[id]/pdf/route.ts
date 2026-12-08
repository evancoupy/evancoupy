import { documentPdfResponse } from "@/lib/pdf/pdf-response";

export async function GET(request: Request, ctx: RouteContext<"/notes-de-credit/[id]/pdf">) {
  const { id } = await ctx.params;
  return documentPdfResponse(request, "CREDIT_NOTE", id);
}

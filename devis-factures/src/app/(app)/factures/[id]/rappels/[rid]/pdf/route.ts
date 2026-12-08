import { reminderPdfResponse } from "@/lib/pdf/pdf-response";

export async function GET(request: Request, ctx: RouteContext<"/factures/[id]/rappels/[rid]/pdf">) {
  const { id, rid } = await ctx.params;
  return reminderPdfResponse(request, id, rid);
}

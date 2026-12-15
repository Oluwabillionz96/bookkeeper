import { deleteSession } from "@/libs/session";

export async function GET(request: Request) {
  await deleteSession();

  return Response.redirect(new URL("/login", request.url), 303);
}

import { contact } from "@/lib/contact-handler";

export async function POST(request: Request) {
  return contact(request, process.env);
}

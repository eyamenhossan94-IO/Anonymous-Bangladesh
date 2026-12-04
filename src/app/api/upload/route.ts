import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { processAndStoreImage } from "@/lib/media/storage";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required to upload media." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const arrayBuf = await file.arrayBuffer();
    const stored = await processAndStoreImage(Buffer.from(arrayBuf));
    return NextResponse.json(stored, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

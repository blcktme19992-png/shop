import { NextResponse } from "next/server";
import { getAuthUser, getMemberForUser, getProfile } from "@/lib/auth";

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ loggedIn: false });
  const profile = await getProfile();
  const member = await getMemberForUser(user.id);
  return NextResponse.json({
    loggedIn: Boolean(member),
    role: profile?.role || null,
    email: member?.email || profile?.email || null,
    username: member?.username || null,
  });
}

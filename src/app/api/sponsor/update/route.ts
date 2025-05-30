import { getUserByAuthHeader } from "@/lib/apiUtils";
import { bigintToString } from "@/lib/utils";
import { setSponsorProfile } from "@/utils/dbUtils";
import { NextRequest, NextResponse } from "next/server";
import { logToDiscord } from "@/utils/logger";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return NextResponse.json(
      { error: "Authorization header is required" },
      { status: 400 }
    );
  }
  const user = await getUserByAuthHeader(authHeader);
  if (!user) {
    return NextResponse.json(
      { error: "Invalid Authorization Header" },
      { status: 401 }
    );
  }

  const { id, name, link, twitter, telegram, discord, description } =
    await req.json();

  try {
    const sponsorData = {
      id: Number(id),
      name: name,
      link: link || "",
      twitter: twitter || "",
      telegram: telegram || "",
      discord: discord || "",
      description: description || "",
    };

    console.log(sponsorData);

    const response = await db.sponsor.update({
      where: { id: Number(id) },
      data: sponsorData,
    });

    console.log(response);

    await logToDiscord(
      `Sponsor updated for user ${user.login}: ${name}`,
      "INFO"
    );

    return NextResponse.json({
      success: true,
      userId: user.id,
      response: bigintToString(response),
    });
  } catch (error) {
    await logToDiscord(`sponsor/settings: ${(error as any).message}`, "ERROR");
    return NextResponse.json(
      { success: false, message: (error as any).message },
      { status: 500 }
    );
  }
}

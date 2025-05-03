import { getUserByAuthHeader } from "@/lib/apiUtils";
import { adminGithub } from "@/lib/constants";
import { bigintToString } from "@/lib/utils";
import { getSponsorProfile, setSponsorProfile } from "@/utils/dbUtils";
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

  const {
    firstName,
    lastName,
    username,
    name,
    link,
    twitter,
    telegram,
    discord,
    bio,
    entityName,
    industry,
    image,
  } = await req.json();

  if (!name || !telegram || !bio) {
    return NextResponse.json(
      { error: "Company name, Telegram, and bio are required" },
      { status: 400 }
    );
  }

  try {
    // Update User with username only
    await db.user.update({
      where: { githubId: BigInt(user.id) },
      data: {
        githubUsername: username || user.login,
      },
    });

    // Create or update Sponsor profile
    const sponsorData = {
      name,
      link,
      twitter: twitter || "",
      telegram,
      discord: discord || "",
      description: JSON.stringify({ bio, entityName, industry }),
      image,
      type: "company",
    };

    const response = bigintToString(
      await setSponsorProfile(BigInt(user.id), sponsorData)
    );

    await logToDiscord(
      `Sponsor profile created/updated for user ${user.login}: ${name}`,
      "INFO"
    );

    return NextResponse.json({
      success: true,
      userId: user.id,
      response,
    });
  } catch (error) {
    await logToDiscord(`unescrowedprofile/POST: ${(error as any).message}`, "ERROR");
    return NextResponse.json(
      { success: false, message: (error as any).message },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }
    const sponsor = bigintToString(await getSponsorProfile(BigInt(userId)));
    if (!sponsor) {
      return NextResponse.json(
        { error: "Sponsor profile not found" },
        { status: 404 }
      );
    }
    const description = JSON.parse(sponsor.description || "{}");
    return NextResponse.json({
      success: true,
      userId,
      sponsor: {
        ...sponsor,
        bio: description.bio || "",
        entityName: description.entityName || "",
        industry: description.industry || "",
      },
    });
  } catch (error) {
    await logToDiscord(`unescrowedprofile/GET: ${(error as any).message}`, "ERROR");
    return NextResponse.json(
      { success: false, message: (error as any).message },
      { status: 500 }
    );
  }
}

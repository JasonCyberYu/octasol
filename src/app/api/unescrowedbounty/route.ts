import { getUserByAuthHeader } from "@/lib/apiUtils";
import { bigintToString } from "@/lib/utils";
import {
  getUnscrowedBounty,
  getUnscrowedBountyById,
  setUnscrowedBounty,
} from "@/utils/dbUtils";
import { NextRequest, NextResponse } from "next/server";
import { logToDiscord } from "@/utils/logger";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  const { searchParams } = new URL(req.url);
  const bountyId = searchParams.get("id");
  const status = searchParams.get("status");
  const sponsorId = searchParams.get("sponsorId");

  let user: any = false;
  if (authHeader && authHeader !== "Bearer") {
    user = await getUserByAuthHeader(authHeader);
  }

  try {
    if (bountyId) {
      const bounty = bigintToString(
        await getUnscrowedBountyById(parseInt(bountyId), user ? user.login : false)
      );
      return NextResponse.json({ response: bounty }, { status: 200 });
    }

    const whereClause: any = {};
    if (status) whereClause.status = parseInt(status);
    if (sponsorId) whereClause.sponsor = { githubId: BigInt(sponsorId) };

    const bounties = bigintToString(
      await getUnscrowedBounty(user ? user.login : false, whereClause)
    );
    return NextResponse.json({
      bounties,
      status: 200,
    });
  } catch (error) {
    await logToDiscord(`unescrowed/GET: ${(error as any).message}`, "ERROR");
    return NextResponse.json(
      { success: false, message: (error as any).message },
      { status: 500 }
    );
  }
}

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

  const { sponsorid, bountyname, price, skills, time, contact, bountyDescription } = await req.json();

  if (!sponsorid || !bountyname || !price || !skills || !time || !contact || !bountyDescription) {
    return NextResponse.json(
      { error: "All bounty fields are required" },
      { status: 400 }
    );
  }

  // Verify user is the sponsor
  const sponsor = await db.sponsor.findFirst({
    where: { githubId: BigInt(user.id), id: parseInt(sponsorid) },
  });
  if (!sponsor) {
    return NextResponse.json(
      { error: "User is not authorized to create bounties for this sponsor" },
      { status: 403 }
    );
  }

  const bounty = {
    bountyname,
    price: parseInt(price),
    skills,
    time,
    contact,
    bountyDescription,
  };

  try {
    const response = bigintToString(
      await setUnscrowedBounty(sponsorid, bounty)
    );

    await logToDiscord(
      `Bounty ${bountyname} created by sponsor ${sponsor.name} (user: ${user.login})`,
      "INFO"
    );

    return NextResponse.json({
      success: true,
      sponsorid,
      response,
    });
  } catch (error) {
    await logToDiscord(`unescrowed/POST: ${(error as any).message}`, "ERROR");
    return NextResponse.json(
      { success: false, message: (error as any).message },
      { status: 500 }
    );
  }
}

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
            `Sponsor settings updated for user ${user.login}: ${name}`,
            "INFO"
        );

        return NextResponse.json({
            success: true,
            userId: user.id,
            response,
        });
    } catch (error) {
        await logToDiscord(`sponsor/settings: ${(error as any).message}`, "ERROR");
        return NextResponse.json(
            { success: false, message: (error as any).message },
            { status: 500 }
        );
    }
}

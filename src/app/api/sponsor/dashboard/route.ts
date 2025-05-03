import { getUserByAuthHeader } from "@/lib/apiUtils";
import { bigintToString } from "@/lib/utils";
import { logToDiscord } from "@/utils/logger";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    try {
        const sponsor = await db.sponsor.findFirst({
            where: { githubId: BigInt(user.id) },
            include: {
                bounties: {
                    where: status ? { status: parseInt(status) } : {},
                    include: { submissions: true },
                },
            },
        });

        if (!sponsor) {
            return NextResponse.json(
                { error: "Sponsor profile not found" },
                { status: 404 }
            );
        }

        const totalRewarded = sponsor.bounties
            .filter(b => b.status === 3)
            .reduce((sum, b) => sum + b.price, 0);
        const totalListings = sponsor.bounties.length;
        const totalSubmissions = sponsor.bounties.reduce(
            (sum, b) => sum + b.submissions.length,
            0
        );

        const description = JSON.parse(sponsor.description || "{}");

        const dashboardData = {
            sponsor: {
                id: sponsor.id,
                name: sponsor.name,
                image: sponsor.image,
                createdAt: sponsor.createdAt,
                bio: description.bio || "",
                entityName: description.entityName || "",
                industry: description.industry || "",
            },
            metrics: {
                totalRewarded,
                totalListings,
                totalSubmissions,
            },
            bounties: bigintToString(sponsor.bounties),
        };

        return NextResponse.json({
            success: true,
            data: dashboardData,
        });
    } catch (error) {
        await logToDiscord(`sponsor/dashboard: ${(error as any).message}`, "ERROR");
        return NextResponse.json(
            { success: false, message: (error as any).message },
            { status: 500 }
        );
    }
}

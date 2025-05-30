"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Wallet,
  Trophy,
  Users,
  Plus,
  MoreVertical,
  Pencil,
  Trash2,
  Eye,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useSelector } from "react-redux";
import { GET } from "@/config/axios/requests";
import { tryCatch } from "bullmq";
import Image from "next/image";

type Props = {
  params: {
    sponsorid: string;
  };
};

const SponsorDashboard = (props: Props) => {
  const user = useSelector((state: any) => state.user);
  const [sponsorData, setSponsorData] = useState<any>(null);
  const [selectedSponsor, setSelectedSponsor] = useState<any>(null);

  const fetchSponsorData = async () => {
    try {
      const response = await GET("/sponsor/dashboard", {
        Authorization: `Bearer ${user.accessToken}`,
      });
      console.log(response);
      if (response) {
        setSponsorData(response.data);
      }
    } catch (error) {}
  };

  useEffect(() => {
    if (user.accessToken) fetchSponsorData();
  }, [user]);

  useEffect(() => {
    if (sponsorData) {
      const sponsor = sponsorData.find(
        (item: any) => item.sponsor.id === parseInt(props.params.sponsorid)
      );
      if (sponsor) {
        setSelectedSponsor(sponsor);
      }
    }
  }, [sponsorData, props.params.sponsorid]);

  // const getStatusColor = (status: string) => {
  //   switch (status.toLowerCase()) {
  //     case "active":
  //       return "bg-green-500/10 text-green-500";
  //     case "draft":
  //       return "bg-yellow-500/10 text-yellow-500";
  //     case "completed":
  //       return "bg-blue-500/10 text-blue-500";
  //     default:
  //       return "bg-gray-500/10 text-gray-500";
  //   }
  // };
  return (
    <div className="w-full h-full p-5 space-y-8">
      <div className="flex justify-end items-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Create Bounty
            </Button>
          </DialogTrigger>
        </Dialog>
      </div>

      {selectedSponsor && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <Wallet className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Rewarded
                  </p>
                  <h3 className="text-2xl font-bold">
                    {selectedSponsor.metrics.totalRewarded} SOL
                  </h3>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <Trophy className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Listings
                  </p>
                  <h3 className="text-2xl font-bold">
                    {selectedSponsor.metrics.totalListings}
                  </h3>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Submissions
                  </p>
                  <h3 className="text-2xl font-bold">
                    {selectedSponsor.metrics.totalSubmissions}
                  </h3>
                </div>
              </div>
            </Card>
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bounty Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Submissions</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedSponsor.bounties?.map((bounty: any) => (
                  <TableRow key={bounty.id}>
                    <TableCell className="font-medium">
                      {bounty.bountyname}
                    </TableCell>
                    <TableCell>{bounty.price} $</TableCell>
                    <TableCell>
                      <Badge>
                        {bounty.status === 2 ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {new Date(bounty.time).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{bounty.submissions?.length || 0}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>
                            <Eye className="h-4 w-4 mr-2" /> View Details
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
};

export default SponsorDashboard;

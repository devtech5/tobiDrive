import { UserProfile } from "@clerk/nextjs";
import { DashboardHeader } from "@/components/layout/DashboardHeader";

export default function ProfilePage() {
  return (
    <>
      <DashboardHeader title="Mon profil" subtitle="Gérez votre compte et votre sécurité" />
      <div className="flex-1 p-4 sm:p-6 flex justify-center">
        <UserProfile
          routing="path"
          path="/dashboard/kyc/profile"
          appearance={{
            elements: {
              rootBox: "w-full max-w-2xl",
              card: "shadow-sm border-0 rounded-2xl w-full",
              navbar: "rounded-xl",
              navbarButton__apiKeys: { display: "none" },
              profilePage__apiKeys: { display: "none" },
            },
          }}
        />
      </div>
    </>
  );
}

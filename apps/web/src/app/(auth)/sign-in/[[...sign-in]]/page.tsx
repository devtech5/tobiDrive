"use client";

import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";

export default function SignInPage() {
  const { t } = useLang();
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="flex flex-col items-center gap-8">

        {/* Logo cliquable */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">T</span>
          </div>
          <span className="text-white text-2xl font-bold group-hover:text-blue-400 transition-colors">
            Tobi Drive
          </span>
        </Link>

        <SignIn
          appearance={{
            elements: {
              rootBox: "shadow-2xl",
              card: "rounded-2xl border border-slate-800 bg-slate-900",
              headerTitle: "text-white",
              headerSubtitle: "text-slate-400",
              socialButtonsBlockButton: "border-slate-700 bg-slate-800 text-white hover:bg-slate-700",
              dividerLine: "bg-slate-700",
              dividerText: "text-slate-500",
              formFieldLabel: "text-slate-300",
              formFieldInput: "bg-slate-800 border-slate-700 text-white",
              formButtonPrimary: "bg-blue-600 hover:bg-blue-700",
              footerActionLink: "text-blue-400 hover:text-blue-300",
              identityPreviewText: "text-slate-300",
              identityPreviewEditButton: "text-blue-400",
            },
          }}
        />

        {/* Retour à l'accueil */}
        <Link
          href="/"
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-sm transition-colors"
        >
          <ArrowLeft size={14} />
          {t("auth_back_home")}
        </Link>

      </div>
    </div>
  );
}

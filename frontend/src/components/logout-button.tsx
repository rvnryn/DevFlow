"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    setLoading(true);
    try {
      await api.logout();
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={onLogout} disabled={loading} className="text-muted-foreground hover:text-foreground">
      <LogOut className="size-4" />
      <span className="hidden sm:inline">{loading ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}

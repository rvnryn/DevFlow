"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, type ApiUser } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .me()
      .then((me) => {
        setUser(me);
        setDisplayName(me.displayName);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function onProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setProfileMessage(null);
    try {
      const updated = await api.updateProfile({ displayName });
      setUser(updated);
      setProfileMessage("Profile updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    }
  }

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPasswordMessage(null);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage("Password changed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password");
    }
  }

  return (
    <AppShell title="Settings" description="Manage your profile and account security.">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {loading ? (
          <Card>
            <CardContent className="py-8 text-sm text-muted-foreground">Loading settings...</CardContent>
          </Card>
        ) : !user ? (
          <Card>
            <CardContent className="space-y-4 py-8">
              <div>
                <p className="text-sm font-medium text-foreground">Authentication required</p>
                <p className="mt-1 text-sm text-muted-foreground">You need to sign in to access settings.</p>
              </div>
              <Link href="/login" className={cn(buttonVariants())}>
                Sign in
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {error && <Card className="border-destructive/30"><CardContent className="py-4 text-sm text-destructive">{error}</CardContent></Card>}

            <Card>
              <CardHeader>
                <CardTitle>Profile</CardTitle>
                <CardDescription>Update how your account appears in DevFlow.</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={onProfileSubmit}>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={user.email} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="displayName">Display name</Label>
                    <Input
                      id="displayName"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Your name"
                    />
                  </div>
                  {profileMessage && <p className="text-sm text-success">{profileMessage}</p>}
                  <Button type="submit">Save profile</Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Password</CardTitle>
                <CardDescription>Use a strong password with at least 8 characters.</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={onPasswordSubmit}>
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current password</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      minLength={8}
                      maxLength={72}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New password</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      maxLength={72}
                    />
                  </div>
                  {passwordMessage && <p className="text-sm text-success">{passwordMessage}</p>}
                  <Button type="submit">Change password</Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

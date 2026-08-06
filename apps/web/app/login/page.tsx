import type { Metadata } from "next";
import { LoginPanel } from "@/components/auth/LoginPanel";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to Vidyoza to unlock longer downloads. Google, GitHub, email and one-time codes supported.",
  robots: { index: false },
};

export default function LoginPage() {
  return <LoginPanel />;
}
